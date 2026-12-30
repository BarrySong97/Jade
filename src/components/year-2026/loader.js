/**
 * @purpose 年终总结 2026：把图片、贴图和五个画面都准备好，再打开页面
 * @role    loader.astro 引入，也是五个画面唯一的加载入口
 * @deps    各画面脚本、src/assets/year-2026
 * @gotcha  单项失败只跳过不拦路；整体超时的兜底在 YearReview 的内联脚本里，本文件没跑起来也能进页面。
 *          视频不算进度，进页面后才开始缓冲
 */
import butterfly from "@/assets/year-2026/butterfly.webp?url";
import license from "@/assets/year-2026/license.webp?url";
import note from "@/assets/year-2026/refund-note.webp?url";

const cars = Object.values(
  import.meta.glob("@/assets/year-2026/car/*.webp", {
    eager: true,
    query: "?url",
    import: "default",
  }),
);
const scenes = {
  typing: () => import("./typing.js"),
  line: () => import("./line.js"),
  casino: () => import("./casino.js"),
  license: () => import("./license.js"),
  prairie: () => import("./prairie.js"),
};
const root = document.documentElement,
  box = document.querySelector("#loader"),
  bar = document.querySelector("#loader-bar"),
  num = document.querySelector("#loader-num"),
  video = document.querySelector("video");

let total = 0,
  done = 0;
// 画面初始化比一张图重得多，weight 让进度条走得均匀些
function track(promise, weight = 1) {
  total += weight;
  return promise
    .catch((error) => console.warn("loader", error))
    .then(() => {
      done += weight;
      const p = Math.round((done / total) * 100);
      bar.style.scale = `${p / 100} 1`; // Tailwind 4 的 scale-x-0 写的是 scale，不是 transform
      num.textContent = p;
      box.setAttribute("aria-valuenow", p);
    });
}
const settled = (img) =>
  new Promise((ok) => {
    if (img.complete) return ok();
    img.onload = img.onerror = ok;
  });
const fetchImage = (url) => {
  const img = new Image();
  img.src = url;
  return settled(img);
};
// 初始化一个画面要卡 0.1–0.25 秒，中间让一下，进度条才动得起来。不用 rAF：标签页在后台时它不走
const breathe = () => new Promise((ok) => setTimeout(ok, 30));

const textures = [butterfly, license, note].map((url) => track(fetchImage(url)));
const photos = [...document.images].map((img) => {
  img.loading = "eager";
  return track(settled(img));
});
const frames = [...cars, video?.poster].filter(Boolean).map((url) => track(fetchImage(url)));
let last = Promise.resolve();
const drawn = [...document.querySelectorAll("[data-scene]")].map((el) => {
  // 一个个来；不支持 WebGL 时那一块留空，不影响读文章
  last = track(last.then(breathe).then(scenes[el.dataset.scene]), 6);
  return last;
});

await Promise.all([...textures, ...photos, ...frames, ...drawn]);
await new Promise((ok) => setTimeout(ok, 300)); // 让进度条走到头
delete root.dataset.loading;
if (video) video.preload = "auto";
