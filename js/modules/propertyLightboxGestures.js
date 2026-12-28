const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const CLICK_ZOOM = 2.5;

const SWIPE_THRESHOLD = 50;
const MOVE_THRESHOLD = 8;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function createPropertyLightboxGestures({
    stage,
    image,
    zoomButton,
    onNavigate
}) {

    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    let gesture = null;
    let pinch = null;
    let wasMultiTouch = false;

    const pointers = new Map();


    // Impede interações enquanto a imagem estiver indisponível.
    function isImageReady() {
        return (
            !image.hidden &&
            image.complete &&
            image.naturalWidth > 0
        );
    }


    // Limita o deslocamento às dimensões da imagem ampliada.
    function constrainOffsets() {

        const maxX = Math.max(
            0,
            (image.offsetWidth * scale - stage.clientWidth) / 2
        );

        const maxY = Math.max(
            0,
            (image.offsetHeight * scale - stage.clientHeight) / 2
        );

        offsetX = clamp(offsetX, -maxX, maxX);
        offsetY = clamp(offsetY, -maxY, maxY);

    }


    function refresh() {

        constrainOffsets();

        image.style.transform =
            `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;

        const zoomed = scale > MIN_ZOOM;

        stage.classList.toggle("is-zoomed", zoomed);

        zoomButton.disabled = !isImageReady();

        zoomButton.setAttribute(
            "aria-pressed",
            String(zoomed)
        );

    }


    function reset() {

        for (const pointerId of pointers.keys()) {

            if (stage.hasPointerCapture(pointerId)) {
                stage.releasePointerCapture(pointerId);
            }

        }

        pointers.clear();

        scale = MIN_ZOOM;
        offsetX = 0;
        offsetY = 0;

        gesture = null;
        pinch = null;
        wasMultiTouch = false;

        stage.classList.remove("is-dragging");

        refresh();

    }


    function toggleZoom() {

        if (!isImageReady()) return;

        scale = scale > MIN_ZOOM
            ? MIN_ZOOM
            : CLICK_ZOOM;

        offsetX = 0;
        offsetY = 0;

        refresh();

    }


    // Retorna as coordenadas relativas ao centro do visualizador.
    function getPoint(event) {

        const rect = stage.getBoundingClientRect();

        return {
            x: event.clientX - rect.left - rect.width / 2,
            y: event.clientY - rect.top - rect.height / 2
        };

    }


    function getPinchMetrics() {

        const [first, second] = Array.from(
            pointers.values()
        );

        return {
            distance: Math.hypot(
                second.x - first.x,
                second.y - first.y
            ),

            x: (first.x + second.x) / 2,
            y: (first.y + second.y) / 2
        };

    }


    function startGesture(point, pointerType, onImage) {

        gesture = {
            startX: point.x,
            startY: point.y,
            offsetX,
            offsetY,
            pointerType,
            onImage,
            moved: false
        };

    }


    function handlePointerDown(event) {

        if (!isImageReady()) return;

        if (
            event.pointerType === "mouse" &&
            event.button !== 0
        ) return;

        if (event.target.closest("button")) return;

        if (pointers.size >= 2) return;

        const point = getPoint(event);

        pointers.set(event.pointerId, point);

        stage.setPointerCapture(event.pointerId);

        if (pointers.size === 1) {

            wasMultiTouch = false;

            startGesture(
                point,
                event.pointerType,
                event.target === image
            );

        } else {

            wasMultiTouch = true;

            const metrics = getPinchMetrics();

            pinch = {
                ...metrics,
                scale,
                offsetX,
                offsetY
            };

            gesture = null;

        }

    }


    function handlePointerMove(event) {

        if (!pointers.has(event.pointerId)) return;

        const point = getPoint(event);

        pointers.set(event.pointerId, point);


        // Zoom com dois dedos.
        if (pointers.size === 2 && pinch) {

            const metrics = getPinchMetrics();

            if (!pinch.distance) return;

            scale = clamp(
                pinch.scale * metrics.distance / pinch.distance,
                MIN_ZOOM,
                MAX_ZOOM
            );

            const ratio = scale / pinch.scale;

            offsetX =
                metrics.x -
                (pinch.x - pinch.offsetX) * ratio;

            offsetY =
                metrics.y -
                (pinch.y - pinch.offsetY) * ratio;

            refresh();

            return;

        }


        if (!gesture) return;

        const deltaX = point.x - gesture.startX;
        const deltaY = point.y - gesture.startY;

        if (
            Math.hypot(deltaX, deltaY) > MOVE_THRESHOLD
        ) {
            gesture.moved = true;
        }


        // Deslocamento da imagem ampliada.
        if (scale > MIN_ZOOM && gesture.moved) {

            offsetX = gesture.offsetX + deltaX;
            offsetY = gesture.offsetY + deltaY;

            stage.classList.add("is-dragging");

            refresh();

        }

    }


    function handlePointerEnd(event, cancelled = false) {

        if (!pointers.has(event.pointerId)) return;

        const point = getPoint(event);

        pointers.delete(event.pointerId);

        if (stage.hasPointerCapture(event.pointerId)) {
            stage.releasePointerCapture(event.pointerId);
        }

        pinch = null;

        stage.classList.remove("is-dragging");


        // Permite continuar arrastando após soltar um dedo.
        if (pointers.size === 1) {

            const [remaining] = pointers.values();

            startGesture(
                remaining,
                event.pointerType,
                false
            );

            return;

        }


        const finishedGesture = gesture;

        gesture = null;

        const hadMultiplePointers = wasMultiTouch;

        wasMultiTouch = false;

        if (
            cancelled ||
            hadMultiplePointers ||
            !finishedGesture
        ) return;


        const deltaX = point.x - finishedGesture.startX;
        const deltaY = point.y - finishedGesture.startY;

        const moved =
            finishedGesture.moved ||
            Math.hypot(deltaX, deltaY) > MOVE_THRESHOLD;


        // Swipe: trocar de foto somente sem ampliação.
        if (
            finishedGesture.pointerType === "touch" &&
            scale === MIN_ZOOM &&
            Math.abs(deltaX) >= SWIPE_THRESHOLD &&
            Math.abs(deltaX) > Math.abs(deltaY) * 1.3
        ) {

            onNavigate(deltaX < 0 ? 1 : -1);

            return;

        }


        // Clique com mouse: alternar ampliação.
        if (
            finishedGesture.pointerType === "mouse" &&
            !moved &&
            finishedGesture.onImage
        ) {
            toggleZoom();
        }

    }


    stage.addEventListener(
        "pointerdown",
        handlePointerDown
    );

    stage.addEventListener(
        "pointermove",
        handlePointerMove
    );

    stage.addEventListener("pointerup", event => {
        handlePointerEnd(event);
    });

    stage.addEventListener("pointercancel", event => {
        handlePointerEnd(event, true);
    });

    stage.addEventListener("lostpointercapture", event => {
        handlePointerEnd(event, true);
    });

    image.addEventListener("load", refresh);

    zoomButton.addEventListener("click", toggleZoom);

    window.addEventListener("resize", reset);

    return {
        reset,
        refresh
    };

}