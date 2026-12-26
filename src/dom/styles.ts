/** One stylesheet for the React component and the custom element. */
export const CSS = `
.mascote{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle}
.mascote-figure{display:block;flex:none;padding:0;border:0;background:none;color:inherit}
.mascote-figure svg{display:block;width:100%;height:100%;overflow:visible;transition:transform .15s ease-out}
.mascote-button{cursor:pointer;border-radius:24%;-webkit-tap-highlight-color:transparent}
.mascote-button:focus-visible,.mascote-close:focus-visible{outline:3px solid currentColor;outline-offset:2px}
.mascote-bubble{position:relative;box-sizing:border-box;width:max-content;max-width:min(280px,calc(100vw - 32px));display:flex;align-items:center;gap:4px;margin-bottom:10px;padding:12px 18px;border-radius:20px;background:var(--mascote-bubble,#161b33);color:var(--mascote-bubble-text,#fff);font-size:16px;font-weight:600;line-height:1.35;text-align:center;text-wrap:balance;overflow-wrap:anywhere}
.mascote-bubble::after{content:"";position:absolute;left:50%;top:100%;margin:-1px 0 0 -11px;border:11px solid transparent;border-bottom:0;border-top-color:var(--mascote-bubble,#161b33)}
.mascote-closable{padding:4px 4px 4px 18px;text-align:left;text-wrap:pretty}
.mascote-closable .mascote-text{padding:8px 0}
.mascote-close{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:16px;background:none;color:inherit;cursor:pointer}
.mascote-peek{position:fixed;bottom:env(safe-area-inset-bottom,0px);left:max(16px,env(safe-area-inset-left,0px));right:max(16px,env(safe-area-inset-right,0px));display:flex;flex-direction:column;pointer-events:none}
.mascote-peek .mascote-bubble,.mascote-peek .mascote-button,.mascote-form .mascote-close{pointer-events:auto}
.mascote-peek .mascote-button{margin-bottom:calc(var(--mascote-size,120px) * -.2)}
.mascote-left{align-items:flex-start}
.mascote-center{align-items:center}
.mascote-right{align-items:flex-end}
.mascote-left .mascote-bubble::after{left:calc(var(--mascote-size,120px) / 2)}
.mascote-right .mascote-bubble::after{left:auto;right:calc(var(--mascote-size,120px) / 2 - 11px)}
.mascote-form{position:absolute;top:0;left:0;width:0;height:0;pointer-events:none}
.mascote-spot{position:absolute;display:flex;align-items:flex-end;width:max-content}
.mascote-spot .mascote-bubble{margin:0 12px 42px 0;max-width:var(--mascote-room,280px)}
.mascote-spot .mascote-bubble::after{left:100%;top:auto;bottom:14px;margin:0 0 0 -1px;border:11px solid transparent;border-right:0;border-left-color:var(--mascote-bubble,#161b33)}
.mascote-beside{flex-direction:column;align-items:flex-start}
.mascote-beside .mascote-bubble{margin:0 0 10px}
.mascote-beside .mascote-bubble::after{left:calc(var(--mascote-size,120px) / 2);top:100%;bottom:auto;margin:-1px 0 0 -11px;border:11px solid transparent;border-bottom:0;border-top-color:var(--mascote-bubble,#161b33)}
.mascote-moving .mascote-bob{animation:mascote-bob 3.4s ease-in-out infinite}
.mascote-moving .mascote-eyes{transform-box:fill-box;transform-origin:center;animation:mascote-blink 4.8s infinite}
.mascote-moving.mascote-peek .mascote-visit{animation:mascote-peek .6s cubic-bezier(.2,.9,.3,1.1)}
.mascote-moving.mascote-peek .mascote-leaving{animation:mascote-leave .3s ease-in forwards}
.mascote-moving .mascote-spot{animation:mascote-hop .5s ease-out}
.mascote-visit{display:flex;flex-direction:column;align-items:inherit}
@keyframes mascote-bob{50%{transform:translateY(-6px)}}
@keyframes mascote-blink{0%,94%,to{transform:scaleY(1)}97%{transform:scaleY(.08)}}
@keyframes mascote-peek{0%{transform:translateY(110%)}}
@keyframes mascote-leave{to{transform:translateY(110%)}}
@keyframes mascote-hop{0%{transform:translateY(40px) scale(.7)}60%{transform:translateY(-10px) scale(1.04)}}
@media (prefers-reduced-motion:reduce){.mascote-moving *,.mascote-moving{animation:none!important}.mascote-figure svg{transition:none}}
`;

const ID = 'mascote-styles';

/** Adds the stylesheet to the page once. */
export function injectStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(ID)) return;
  const style = document.createElement('style');
  style.id = ID;
  style.textContent = CSS;
  document.head.append(style);
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
