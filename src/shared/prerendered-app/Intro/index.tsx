import { h, Component } from 'preact';

import { linkRef } from 'shared/prerendered-app/util';
import '../../custom-els/loading-spinner';
import logo from 'url:./imgs/logo.png';
import githubLogo from 'url:./imgs/github-logo.svg';
import largePhoto from 'url:./imgs/demos/demo-large-photo.jpg';
import artwork from 'url:./imgs/demos/demo-artwork.jpg';
import deviceScreen from 'url:./imgs/demos/demo-device-screen.png';
import largePhotoIcon from 'url:./imgs/demos/icon-demo-large-photo.jpg';
import artworkIcon from 'url:./imgs/demos/icon-demo-artwork.jpg';
import deviceScreenIcon from 'url:./imgs/demos/icon-demo-device-screen.jpg';
import logoIcon from 'url:./imgs/demos/icon-demo-logo.png';
import heroCompressed from 'url:./imgs/hero/photo-compressed.jpg';
import logoWithText from 'data-url:./imgs/logo-with-text.png';
import * as style from './style.css';
import type SnackBarElement from 'shared/custom-els/snack-bar';
import 'shared/custom-els/snack-bar';

const demos = [
  {
    description: '大尺寸照片',
    size: '2.79 MB',
    filename: 'photo.jpg',
    url: largePhoto,
    iconUrl: largePhotoIcon,
  },
  {
    description: '插画作品',
    size: '2.92 MB',
    filename: 'art.jpg',
    url: artwork,
    iconUrl: artworkIcon,
  },
  {
    description: '设备截图',
    size: '1.62 MB',
    filename: 'pixel3.png',
    url: deviceScreen,
    iconUrl: deviceScreenIcon,
  },
  {
    description: 'PNG 图标',
    size: '801 kB',
    filename: 'ricepic.png',
    url: logo,
    iconUrl: logoIcon,
  },
] as const;

const supportsClipboardAPI =
  !__PRERENDER__ && navigator.clipboard && navigator.clipboard.read;

async function getImageClipboardItem(
  items: ClipboardItem[],
): Promise<undefined | Blob> {
  for (const item of items) {
    const type = item.types.find((type) => type.startsWith('image/'));
    if (type) return item.getType(type);
  }
}

function isImageFile(file: File): boolean {
  return (
    file.type.startsWith('image/') ||
    /\.(avif|gif|jpe?g|jxl|png|qoi|svg|webp)$/i.test(file.name)
  );
}

async function collectDirectoryFiles(
  directoryHandle: any,
  directoryPath = directoryHandle.name,
): Promise<File[]> {
  const files: File[] = [];

  for await (const [name, handle] of directoryHandle.entries()) {
    const path = `${directoryPath}/${name}`;
    if (handle.kind === 'directory') {
      files.push(...(await collectDirectoryFiles(handle, path)));
      continue;
    }

    const file = await handle.getFile();
    if (!isImageFile(file)) continue;
    Object.defineProperty(file, 'webkitRelativePath', {
      configurable: true,
      value: path,
    });
    files.push(file);
  }

  return files;
}

const features = [
  {
    title: '更小',
    body: '更小的图片意味着更快的加载速度。RicePic 可以在保持高质量的同时减小文件体积。',
    stat: { value: '2.79 MB', unit: '→', result: '862 kB' },
  },
  {
    title: '简单',
    body: '打开图片、查看差异，然后立即保存。想继续压缩，也可以调整设置获得更小文件。',
    extra:
      '支持 JPEG、PNG、WebP 和 AVIF，也可以批量处理图片，适合在发布到网页前快速优化体积。',
    stat: { value: '4', unit: '种格式', result: '' },
  },
  {
    title: '安全',
    body: '图片不会离开你的设备，RicePic 会在本地完成所有处理。',
    stat: { value: '0', unit: '次上传', result: '' },
  },
] as const;

interface Props {
  onFiles?: (files: File[]) => void;
  showSnack?: SnackBarElement['showSnackbar'];
}
interface State {
  fetchingDemoIndex?: number;
}

export default class Intro extends Component<Props, State> {
  private fileInput?: HTMLInputElement;
  private directoryInput?: HTMLInputElement;

  private onFileChange = (event: Event): void => {
    const fileInput = event.target as HTMLInputElement;
    const files = fileInput.files ? Array.from(fileInput.files) : [];
    if (files.length === 0) return;
    fileInput.value = '';
    this.props.onFiles!(files);
  };

  private onOpenClick = () => {
    this.fileInput!.click();
  };

  private onOpenDirectoryClick = () => {
    this.openDirectory();
  };

  private openDirectory = async () => {
    const picker = (window as any).showDirectoryPicker;
    if (!picker) {
      this.directoryInput!.setAttribute('webkitdirectory', '');
      this.directoryInput!.click();
      return;
    }

    try {
      const directoryHandle = await picker.call(window);
      const files = await collectDirectoryFiles(directoryHandle);
      if (files.length === 0) {
        await this.props.showSnack!('目录中没有可处理的图片');
        return;
      }
      this.props.onFiles!(files);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      await this.props.showSnack!('目录读取失败');
    }
  };

  private onDemoClick = async (index: number, event: Event) => {
    try {
      this.setState({ fetchingDemoIndex: index });
      const demo = demos[index];
      const blob = await fetch(demo.url).then((r) => r.blob());
      const file = new File([blob], demo.filename, { type: blob.type });
      this.props.onFiles!([file]);
    } catch (err) {
      this.setState({ fetchingDemoIndex: undefined });
      this.props.showSnack!('演示图片加载失败');
    }
  };

  private onPasteClick = async () => {
    let clipboardItems: ClipboardItem[];

    try {
      clipboardItems = await navigator.clipboard.read();
    } catch (err) {
      this.props.showSnack!('没有访问剪贴板的权限');
      return;
    }

    const blob = await getImageClipboardItem(clipboardItems);

    if (!blob) {
      this.props.showSnack!('剪贴板中没有图片');
      return;
    }

    this.props.onFiles!([new File([blob], 'image.unknown')]);
  };

  render({}: Props, { fetchingDemoIndex }: State) {
    return (
      <div class={style.intro}>
        <input
          class={style.hide}
          ref={linkRef(this, 'fileInput')}
          type="file"
          accept="image/*"
          multiple
          onChange={this.onFileChange}
        />
        <input
          class={style.hide}
          ref={linkRef(this, 'directoryInput')}
          type="file"
          accept="image/*"
          multiple
          {...({ webkitdirectory: '' } as any)}
          onChange={this.onFileChange}
        />

        <header class={style.top}>
          <h1 class={style.logoContainer}>
            <img
              class={style.logo}
              src={logoWithText}
              alt="RicePic"
              width="434"
              height="144"
            />
          </h1>
          <a
            class={style.topLink}
            href="https://github.com/GoogleChromeLabs/squoosh"
          >
            <img src={githubLogo} alt="" width="16" height="16" />
            GitHub
          </a>
        </header>

        <main class={style.main}>
          <div class={style.copy}>
            <p class={style.eyebrow}>浏览器本地图片压缩</p>
            <h2 class={style.headline}>压缩图片，不用上传</h2>
            <p class={style.lede}>
              RicePic 在浏览器里减小 JPEG、PNG、WebP 和 AVIF
              的文件体积，处理前后的差异可以直接拖动对比。
            </p>
            <div class={style.actions}>
              <button class={style.primaryButton} onClick={this.onOpenClick}>
                <svg
                  class={style.buttonIcon}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 16V4m0 0L7 9m5-5l5 5M5 20h14" />
                </svg>
                选择图片
              </button>
              <button
                class={style.secondaryButton}
                onClick={this.onOpenDirectoryClick}
              >
                <svg
                  class={style.buttonIcon}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                </svg>
                选择目录
              </button>
            </div>
            <p class={style.hint}>
              拖入图片
              {supportsClipboardAPI ? (
                <span>
                  {' 或 '}
                  <button class={style.textButton} onClick={this.onPasteClick}>
                    粘贴
                  </button>
                </span>
              ) : (
                ' 即可开始'
              )}
            </p>
          </div>

          <figure class={style.preview}>
            <div class={style.previewFrame}>
              <img
                class={style.previewImage}
                src={heroCompressed}
                alt="一只小熊猫在竹叶间进食，展示压缩后的照片"
                width="1200"
                height="803"
              />
              <div class={style.cropMarks} aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
            <figcaption class={style.previewMeta}>
              <span class={style.previewName}>photo.jpg</span>
              <span class={style.previewSize}>
                2.79 MB <span aria-hidden="true">→</span> 862 kB
              </span>
              <span class={style.previewFormat}>MozJPEG · 质量 75</span>
            </figcaption>
          </figure>
        </main>

        <section class={style.demosSection} aria-labelledby="demo-title">
          <div class={style.sectionInner}>
            <div class={style.sectionHead}>
              <h2 id="demo-title" class={style.sectionTitle}>
                没有图片？试试这些示例
              </h2>
              <p class={style.sectionNote}>点击即可在编辑器中打开</p>
            </div>
            <ul class={style.demos}>
              {demos.map((demo, i) => (
                <li>
                  <button
                    class={style.demo}
                    onClick={(event) => this.onDemoClick(i, event)}
                  >
                    <span class={style.demoIconContainer}>
                      <img
                        class={style.demoIcon}
                        src={demo.iconUrl}
                        alt=""
                        width="56"
                        height="56"
                      />
                      {fetchingDemoIndex === i && (
                        <span class={style.demoLoader}>
                          <loading-spinner />
                        </span>
                      )}
                    </span>
                    <span class={style.demoText}>
                      <span class={style.demoName}>{demo.description}</span>
                      <span class={style.demoMeta}>
                        {demo.filename} · {demo.size}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section class={style.features} aria-label="功能说明">
          {features.map((feature) => (
            <article class={style.feature}>
              <div class={style.featureStat}>
                <span class={style.featureValue}>{feature.stat.value}</span>
                <span class={style.featureUnit}>{feature.stat.unit}</span>
                <span class={style.featureResult}>{feature.stat.result}</span>
              </div>
              <h2 class={style.featureTitle}>{feature.title}</h2>
              <p class={style.featureBody}>{feature.body}</p>
              {'extra' in feature && (
                <p class={style.featureBody}>{feature.extra}</p>
              )}
            </article>
          ))}
        </section>

        <footer class={style.footer}>
          <div class={style.sectionInner}>
            <span class={style.footerBrand}>RicePic</span>
            <nav class={style.footerLinks}>
              <a
                class={style.footerLink}
                href="https://github.com/GoogleChromeLabs/squoosh/blob/dev/README.md#privacy"
              >
                隐私
              </a>
              <a
                class={style.footerLink}
                href="https://github.com/GoogleChromeLabs/squoosh"
              >
                GitHub
              </a>
            </nav>
          </div>
        </footer>
      </div>
    );
  }
}
