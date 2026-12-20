/** 可直接序列化给隔离预览的浏览器工具；不读取凭据、不上传、不依赖包作用域。 */
export function createComponentScreenshot({ view = globalThis.window, excludedSelector = "[data-local-development-ui]", sensitiveSelector = 'input, textarea, select, [contenteditable="true"], [data-m0-sensitive]', redactText = (text) => text, } = {}) {
    const window = view;
    const { document, Element, Node, HTMLElement, SVGElement, HTMLImageElement, HTMLCanvasElement,
        HTMLIFrameElement, HTMLVideoElement, HTMLButtonElement, Image, XMLSerializer, File } = view;
    const getComputedStyle = view.getComputedStyle.bind(view);
    const ContextMinWidth = 480;
    const ContextMinHeight = 240;
    const MaxElements = 2_400;
    const MaxEdge = 1_600;
    const Highlight = "#ff4d4f";
    /**
     * 从目标往外找第一个足够大的祖先作为截图范围，太小的按钮单独截图看不出位置。
     * 不越过视口大小或已滚动的祖先，避免把选中按钮扩成另一个滚动区域。
     */
    function screenshotContextIndex(chain, viewport) {
        let index = 0;
        for (let next = 1; next < chain.length; next++) {
            const current = chain[index]?.box;
            if (current && current.width >= ContextMinWidth && current.height >= ContextMinHeight)
                break;
            const candidate = chain[next];
            if (!candidate ||
                candidate.scrolled ||
                candidate.box.width <= 0 ||
                candidate.box.height <= 0 ||
                candidate.box.width > viewport.width ||
                candidate.box.height > viewport.height ||
                (current &&
                    current.width > 0 &&
                    current.height > 0 &&
                    !intersectBoxes(candidate.box, current)))
                break;
            index = next;
        }
        return index;
    }
    function intersectBoxes(a, b) {
        const left = Math.max(a.left, b.left);
        const top = Math.max(a.top, b.top);
        const right = Math.min(a.left + a.width, b.left + b.width);
        const bottom = Math.min(a.top + a.height, b.top + b.height);
        return right > left && bottom > top
            ? { left, top, width: right - left, height: bottom - top }
            : null;
    }
    /**
     * 按目标可见区域与外扩 3px 计算红框矩形，并把描边完整夹紧在画布内侧，
     * 避免贴边元素丢边或被滚动容器裁掉的部分把红框画到相邻区域上。
     */
    function highlightRect(picked, visible, clipBoxes = []) {
        let clipped = intersectBoxes(picked, visible);
        for (const clip of clipBoxes) {
            if (!clipped)
                return null;
            clipped = intersectBoxes(clipped, clip);
        }
        if (!clipped)
            return null;
        const inset = 1.5;
        const pad = 3;
        const left = Math.max(inset, clipped.left - visible.left - pad);
        const top = Math.max(inset, clipped.top - visible.top - pad);
        const right = Math.min(visible.width - inset, clipped.left - visible.left + clipped.width + pad);
        const bottom = Math.min(visible.height - inset, clipped.top - visible.top + clipped.height + pad);
        if (right <= left || bottom <= top)
            return null;
        return { left, top, width: right - left, height: bottom - top };
    }
    function componentScreenshotName(tagName, date = new Date(), ext = "webp") {
        const tag = tagName.replace(/[^a-z0-9-]/gi, "").slice(0, 32) || "element";
        return `组件截图-${tag}-${date.toISOString().replace(/[:.]/g, "-")}.${ext}`;
    }
    const box = (rect) => ({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
    });
    function clips(element) {
        const style = getComputedStyle(element);
        return style.overflowX !== "visible" || style.overflowY !== "visible";
    }
    function styleText(style) {
        // 计算样式把 mask/clip-path/fill 的 url(#id) 解析成带页面地址的绝对 URL，图片内会失效。
        const local = `url("${window.location.href.split("#")[0]}#`;
        let text = "";
        for (let index = 0; index < style.length; index++) {
            const name = style[index];
            if (!name)
                continue;
            let value = style.getPropertyValue(name).replaceAll(local, 'url("#');
            // Chromium 的计算尺寸会截短小数；复制到图片时向上补齐布局精度，避免四字按钮掉一字到下一行。
            if (["width", "height", "inline-size", "block-size"].includes(name) &&
                /^\d+\.\d+px$/.test(value))
                value = `${Math.ceil(Number.parseFloat(value) * 64) / 64}px`;
            text += `${name}:${value};`;
        }
        return text;
    }
    function imageData(source) {
        try {
            if (source instanceof HTMLCanvasElement)
                return source.toDataURL();
            if (!source.complete || !source.naturalWidth)
                return "";
            const canvas = document.createElement("canvas");
            canvas.width = source.naturalWidth;
            canvas.height = source.naturalHeight;
            canvas.getContext("2d")?.drawImage(source, 0, 0);
            return canvas.toDataURL();
        }
        catch {
            // 跨域图片会污染画布，留空即可，不影响其余画面。
            return "";
        }
    }
    /** 仅展开截图内的子树；屏幕外保留布局壳，避免长列表耗尽截图额度。 */
    function cloneWithStyles(root, visible, fullPage = false, rootOrigin) {
        let count = 0;
        const pseudo = [];
        const rootBox = rootOrigin ?? box(root.getBoundingClientRect());
        const rootIsDocument = root === document.documentElement;
        // 图片里没有滚动，粘顶和固定定位的元素会回到未滚动时的位置（顶栏消失、底栏跑到中间）。
        // 这些元素按当前屏幕位置单独画在最上层；粘顶元素原处留一个透明占位，不改变其余排版。
        const pinned = [];
        let pinnedDepth = 0;
        const visit = (source, clip) => {
            if (source.matches(`${excludedSelector}, script, noscript, template`))
                return null;
            const style = getComputedStyle(source);
            if (style.display === "none")
                return null;
            const index = ++count;
            if (count > MaxElements)
                throw new Error("组件过于复杂，未生成截图");
            const bounds = box(source.getBoundingClientRect());
            // 行内文字、无布局盒容器和 SVG 定义仍需保留，否则会改变换行或丢失图形引用。
            const outside = source !== root &&
                bounds.width > 0 &&
                bounds.height > 0 &&
                style.display !== "inline" &&
                !(source instanceof SVGElement) &&
                (!clip || !intersectBoxes(bounds, clip));
            const childClip = clip && (style.overflowX !== "visible" || style.overflowY !== "visible")
                ? intersectBoxes(bounds, clip)
                : clip;
            if (source.matches(sensitiveSelector)) {
                // 敏感区域只保留尺寸，用灰块替代内容。
                const mask = document.createElement("div");
                mask.setAttribute("style", `${styleText(style)}background:#d9d9d9;color:transparent;`);
                return mask;
            }
            const pin = source !== root &&
                !outside &&
                pinnedDepth === 0 &&
                bounds.width > 0 &&
                bounds.height > 0 &&
                (style.position === "sticky" || style.position === "fixed");
            if (pin)
                pinnedDepth++;
            let clone;
            if (outside) {
                // 计算样式含原宽高，浅克隆保留列表占位；不编码不可见图片，也不读取其后代内容。
                clone =
                    source instanceof HTMLCanvasElement ||
                        source instanceof HTMLImageElement ||
                        source instanceof HTMLIFrameElement ||
                        source instanceof HTMLVideoElement
                        ? document.createElement("div")
                        : source.cloneNode(false);
            }
            else if (source instanceof HTMLCanvasElement || source instanceof HTMLImageElement) {
                clone = document.createElement("img");
                const data = imageData(source);
                if (data)
                    clone.setAttribute("src", data);
            }
            else if (source instanceof HTMLIFrameElement || source instanceof HTMLVideoElement) {
                clone = document.createElement("div");
            }
            else {
                clone = source.cloneNode(false);
                for (const child of source.childNodes) {
                    if (child instanceof Element) {
                        const next = visit(child, childClip);
                        if (next) {
                            // scrollTop/Left 不会随 DOM 序列化，移动绘制位置但保留原布局占位。
                            // 整屏截图时 foreignObject 已按 (-scrollX, -scrollY) 偏移，不能再对文档滚动根叠加一次位移。
                            if (source !== document.documentElement &&
                                !((fullPage || rootIsDocument) && source === document.scrollingElement) &&
                                (source.scrollTop || source.scrollLeft) &&
                                (next instanceof HTMLElement || next instanceof SVGElement) &&
                                getComputedStyle(child).position !== "fixed") {
                                const transform = next.style.transform;
                                next.style.transform = `translate(${-source.scrollLeft}px, ${-source.scrollTop}px) ${transform === "none" ? "" : transform}`;
                            }
                            clone.appendChild(next);
                        }
                    }
                    else if (child.nodeType === Node.TEXT_NODE && !source.matches(sensitiveSelector))
                        clone.appendChild(document.createTextNode(redactText(child.textContent ?? "")));
                }
            }
            if (pin)
                pinnedDepth--;
            for (const name of ["src", "srcset", "href", "value", "checked", "selected"])
                if (!(source instanceof SVGElement && name === "href") &&
                    !(name === "src" && clone instanceof HTMLImageElement && !outside))
                    clone.removeAttribute(name);
            clone.setAttribute("style", styleText(style));
            // SVG 图片中的系统字体回退可能稍宽；原本只有一行的按钮保持一行，不能把末字挤出固定高度。
            if (source instanceof HTMLButtonElement &&
                source.clientHeight -
                    Number.parseFloat(style.paddingTop) -
                    Number.parseFloat(style.paddingBottom) <=
                    Number.parseFloat(style.lineHeight) + 1)
                clone.style.whiteSpace = "nowrap";
            for (const kind of outside ? [] : ["::before", "::after"]) {
                const value = getComputedStyle(source, kind);
                if (value.content && value.content !== "none" && value.content !== "normal") {
                    const id = `m0shot-${index}`;
                    clone.classList.add(id);
                    pseudo.push(`.${id}${kind}{${styleText(value)}}`);
                }
            }
            if (pin) {
                clone.style.cssText +=
                    `position:absolute;inset:auto;left:${bounds.left - rootBox.left}px;top:${bounds.top - rootBox.top}px;width:${bounds.width}px;height:${bounds.height}px;margin:0;transform:none;box-sizing:border-box;`;
                pinned.push(clone);
                if (style.position === "fixed")
                    return null;
                const holder = source.cloneNode(false);
                holder.setAttribute("style", `${styleText(style)}position:relative;inset:auto;visibility:hidden;`);
                return holder;
            }
            return clone;
        };
        const clone = visit(root, visible);
        if (!clone)
            throw new Error("所选组件不可截图");
        for (const element of pinned)
            clone.appendChild(element);
        return { clone, css: pseudo.join("\n") };
    }
    /** 截图范围外的底色来自祖先（常见于深色主题挂在 html 上），否则半透明卡片会被垫成白底。 */
    function backdrop(context) {
        for (let current = context.parentElement; current; current = current.parentElement) {
            const color = getComputedStyle(current).backgroundColor;
            if (color && color !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(color))
                return color;
        }
        return "#ffffff";
    }
    function collectTargetClips(target, context) {
        if (target === context)
            return [];
        const targetClips = [];
        for (let ancestor = target.parentElement; ancestor &&
            ancestor !== context &&
            ancestor !== document.body &&
            ancestor !== document.documentElement; ancestor = ancestor.parentElement) {
            if (clips(ancestor))
                targetClips.push(box(ancestor.getBoundingClientRect()));
        }
        return targetClips;
    }
    async function render(context, target, fullPage = false) {
        const viewport = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
        const bounds = box(context.getBoundingClientRect());
        // html 可以固定为一屏高，页面仍能滚到它的布局盒之外。裁剪用整份文档的滚动范围，克隆用原布局尺寸。
        const area = context === document.documentElement
            ? {
                left: -scrollX,
                top: -scrollY,
                width: Math.max(innerWidth, context.scrollWidth),
                height: Math.max(innerHeight, context.scrollHeight),
            }
            : bounds;
        const layout = fullPage ? area : bounds;
        if (fullPage &&
            (area.width > 16384 || area.height > 16384 || area.width * area.height > 32_000_000))
            throw new Error("整页截图尺寸超过上限，请缩小页面范围");
        let visible = fullPage ? area : intersectBoxes(area, viewport);
        for (let parent = context.parentElement; parent && visible; parent = parent.parentElement)
            if (parent !== document.body && parent !== document.documentElement && clips(parent))
                visible = intersectBoxes(visible, box(parent.getBoundingClientRect()));
        if (!visible)
            throw new Error("所选组件不在可见区域内");
        const picked = box(target.getBoundingClientRect());
        const targetClips = collectTargetClips(target, context);
        const background = backdrop(context);
        const { clone, css } = cloneWithStyles(context, visible, fullPage, context === document.documentElement ? area : bounds);
        // 若祖先存在 CSS transform: scale()（如 1280×720 舞台缩放），必须按真实缩放比还原 clone 坐标系，
        // 否则子节点保持未缩放 CSS 尺寸而根节点被强制设成缩放后宽高，导致画面裁切且红框严重错位。
        const rawW = context !== document.documentElement && context instanceof HTMLElement && context.offsetWidth ? context.offsetWidth : layout.width;
        const rawH = context !== document.documentElement && context instanceof HTMLElement && context.offsetHeight ? context.offsetHeight : layout.height;
        const cssScaleX = rawW > 0 ? layout.width / rawW : 1;
        const cssScaleY = rawH > 0 ? layout.height / rawH : 1;
        const hasAncestorScale = context !== document.documentElement && !fullPage && (Math.abs(cssScaleX - 1) > 0.005 || Math.abs(cssScaleY - 1) > 0.005);
        // 根节点按原尺寸画在左上角，脱离原页面里的定位与变换（或保留祖先等效缩放）。
        clone.style.cssText += hasAncestorScale
            ? `box-sizing:border-box;max-width:none;max-height:none;min-width:0;min-height:0;position:relative;inset:auto;margin:0;width:${rawW}px;height:${rawH}px;transform-origin:0 0;transform:scale(${cssScaleX},${cssScaleY});`
            : `box-sizing:border-box;max-width:none;max-height:none;min-width:0;min-height:0;position:relative;inset:auto;margin:0;transform:none;width:${layout.width}px;height:${layout.height}px;`;
        const wrapper = document.createElement("div");
        const sheet = document.createElement("style");
        // 内联的已是当前帧的计算值；动画若在图片里重播会从首帧（常为透明）开始。
        sheet.textContent = `*,*::before,*::after{animation:none!important;transition:none!important}\n${css}`;
        wrapper.append(sheet, clone);
        const markup = new XMLSerializer().serializeToString(wrapper);
        // 图片本身也只分配可见尺寸，避免先解码超长页面再裁剪画布。
        const foW = hasAncestorScale ? Math.max(area.width, rawW) : area.width;
        const foH = hasAncestorScale ? Math.max(area.height, rawH) : area.height;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${visible.width}" height="${visible.height}"><foreignObject x="${area.left - visible.left}" y="${area.top - visible.top}" width="${foW}" height="${foH}">${markup}</foreignObject></svg>`;
        const image = new Image();
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        await image.decode();
        const scale = fullPage
            ? 1
            : Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5, MaxEdge / Math.max(visible.width, visible.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(visible.width * scale));
        canvas.height = Math.max(1, Math.round(visible.height * scale));
        const draw = canvas.getContext("2d");
        if (!draw)
            throw new Error("浏览器不支持截图");
        draw.scale(scale, scale);
        draw.fillStyle = background;
        draw.fillRect(0, 0, visible.width, visible.height);
        draw.drawImage(image, 0, 0);
        if (target !== context) {
            const frame = highlightRect(picked, visible, targetClips);
            if (frame) {
                draw.strokeStyle = Highlight;
                draw.lineWidth = 3;
                draw.strokeRect(frame.left, frame.top, frame.width, frame.height);
            }
        }
        return new Promise((resolve, reject) => {
            canvas.toBlob((value) => {
                if (value) return resolve(value);
                canvas.toBlob((pngVal) => (pngVal ? resolve(pngVal) : reject(new Error("截图失败"))), "image/png");
            }, "image/webp", 0.82);
        });
    }
    /** 截取所选组件及其周边上下文，返回可直接作为反馈附件上传的 WebP（回退 PNG）。 */
    async function captureComponentScreenshot(target) {
        const chain = [];
        for (let current = target; current && current !== document.body && current !== document.documentElement; current = current.parentElement)
            chain.push({
                element: current,
                box: box(current.getBoundingClientRect()),
                scrolled: current !== target && (current.scrollTop > 0 || current.scrollLeft > 0),
            });
        const context = chain[screenshotContextIndex(chain, { width: window.innerWidth, height: window.innerHeight })]
            ?.element ?? target;
        const blob = await render(context, target);
        const mime = blob.type === "image/webp" ? "image/webp" : "image/png";
        const ext = mime === "image/webp" ? "webp" : "png";
        return new File([blob], componentScreenshotName(target.tagName.toLowerCase(), new Date(), ext), {
            type: mime,
        });
    }
    return {
        captureComponentScreenshot,
        /**
         * 截取当前能看到的整屏并用红框标出所选组件。预览批注用它：相似卡片、按钮多时，
         * 只截组件周边看不出是页面上的哪一个。不拼接滚动后的长图。
         */
        capturePageScreenshot: async (target) => {
            const blob = await render(document.documentElement, target);
            const mime = blob.type === "image/webp" ? "image/webp" : "image/png";
            const ext = mime === "image/webp" ? "webp" : "png";
            return new File([blob], componentScreenshotName(target.tagName.toLowerCase(), new Date(), ext), { type: mime });
        },
        /** Agent 整页输出复用遮挡和资源处理，不滚动或修改应用文档。 */
        captureFullPageScreenshot: () => render(document.documentElement, document.documentElement, true),
        // Agent 的无插件通道只绘制当前视口；复用同一遮挡与资源处理，不生成所选组件描边。
        captureViewportScreenshot: () => render(document.documentElement, document.documentElement),
        screenshotContextIndex,
        intersectBoxes,
        highlightRect,
        componentScreenshotName,
    };
}
export const { captureComponentScreenshot, screenshotContextIndex, intersectBoxes, highlightRect, componentScreenshotName, } = createComponentScreenshot();
