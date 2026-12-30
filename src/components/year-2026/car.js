/**
 * @purpose 年终总结 2026：36 张照片拼的一圈车，左右拖着转
 * @role    car.astro 引入
 * @deps    src/assets/year-2026/car/00-35.webp
 * @gotcha  只在第一次滑到时轻轻转一下，回滚不再动（用户要求）；图源汽车之家，上线前要换成自己拍的或拿授权
 */
const frames = Object.entries(
  import.meta.glob("@/assets/year-2026/car/*.webp", {
    eager: true,
    query: "?url",
    import: "default",
  }),
)
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([, url]) => url);
{
  const box = document.querySelector("#car"),
    img = box.firstElementChild,
    N = 36,
    HOME = 34,
    FROM = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : -5;
  const all = [];
  let a = HOME + FROM,
    x = null,
    done = !FROM,
    seen = false,
    raf = 0;
  const show = () => {
    const m = all[((Math.round(a) % N) + N) % N];
    if (m && m.ok && img.src !== m.src) img.src = m.src;
  };
  const intro = () => {
    if (done || !seen || all.filter((m) => m.ok).length < N) return;
    done = true;
    const t0 = performance.now();
    raf = requestAnimationFrame(function f(t) {
      const u = Math.max(0, Math.min(1, (t - t0) / 1000));
      a = HOME + FROM * (1 - u) ** 2;
      show();
      raf = u < 1 ? requestAnimationFrame(f) : 0;
    });
  };
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      for (let i = 0; i < N; i++) {
        const m = (all[i] = new Image());
        m.src = frames[i];
        m.decode().then(
          () => {
            m.ok = true;
            show();
            intro();
          },
          () => {},
        );
      }
    },
    { rootMargin: "800px" },
  ).observe(box);
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      seen = true;
      intro();
    },
    { threshold: 0.9 },
  ).observe(box);
  box.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    done = true;
    cancelAnimationFrame(raf);
    x = e.clientX;
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", (e) => {
    if (x === null) return;
    a += ((e.clientX - x) / box.clientWidth) * N;
    x = e.clientX;
    show();
  });
  for (const n of ["pointerup", "pointercancel"])
    box.addEventListener(n, () => {
      x = null;
    });
  box.addEventListener("dblclick", () => {
    a = HOME;
    show();
  });
}
