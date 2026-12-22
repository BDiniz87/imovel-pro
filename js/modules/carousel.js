// Inicializa um carrossel com navegação horizontal.
export function initCarousel(container, interval = 6000) {

    const track = container.querySelector(
        "[data-carousel-track]"
    );

    const controls = container.querySelector(
        "[data-carousel-controls]"
    );

    const previousButton = container.querySelector(
        "[data-carousel-previous]"
    );

    const nextButton = container.querySelector(
        "[data-carousel-next]"
    );

    const playbackButton = container.querySelector(
        "[data-carousel-playback]"
    );

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    let paused = false;
    let hovered = false;
    let visible = false;


    /* =========================================
       DIMENSÕES
    ========================================= */

    function getMaxScroll() {

        return Math.max(
            0,
            track.scrollWidth - track.clientWidth
        );

    }


    function canScroll() {

        return getMaxScroll() > 2;

    }


    // Calcula a largura de um card incluindo
    // o espaço existente entre os cards.
    function getScrollStep() {

        const slides = track.querySelectorAll(
            ".carousel-slide"
        );

        if (slides.length < 2) {

            return slides[0]?.getBoundingClientRect().width
                ?? 0;

        }

        return (
            slides[1].getBoundingClientRect().left -
            slides[0].getBoundingClientRect().left
        );

    }


    /* =========================================
       CONTROLES
    ========================================= */

    function updateControls() {

        const scrollable = canScroll();

        controls.hidden = !scrollable;

        if (scrollable) {

            track.setAttribute("tabindex", "0");

        } else {

            track.removeAttribute("tabindex");

        }

        playbackButton.hidden = reducedMotion.matches;

        playbackButton.textContent = paused
            ? "Reproduzir"
            : "Pausar";

    }


    function pausePlayback() {

        paused = true;

        updateControls();

    }


    /* =========================================
       MOVIMENTAÇÃO
    ========================================= */

    function move(direction) {

        if (!canScroll()) return;

        const currentScroll = track.scrollLeft;

        const maxScroll = getMaxScroll();

        const step = getScrollStep();

        if (step <= 0) return;

        let target;

        let wrapping = false;

        // Retorna ao início após o último imóvel.
        if (
            direction > 0 &&
            currentScroll >= maxScroll - 2
        ) {

            target = 0;

            wrapping = true;

        // Vai ao final quando voltar a partir do início.
        } else if (
            direction < 0 &&
            currentScroll <= 2
        ) {

            target = maxScroll;

            wrapping = true;

        } else {

            const currentIndex = Math.round(
                currentScroll / step
            );

            target = (currentIndex + direction) * step;

            target = Math.max(
                0,
                Math.min(target, maxScroll)
            );

        }

        track.scrollTo({

            left: target,

            behavior: reducedMotion.matches || wrapping
                ? "instant"
                : "smooth"

        });

    }


    /* =========================================
       REPRODUÇÃO AUTOMÁTICA
    ========================================= */

    function shouldPlay() {

        return (
            !paused &&
            !hovered &&
            visible &&
            !document.hidden &&
            !reducedMotion.matches &&
            !container.contains(document.activeElement) &&
            canScroll()
        );

    }


    window.setInterval(() => {

        if (shouldPlay()) {

            move(1);

        }

    }, interval);


    /* =========================================
       NAVEGAÇÃO MANUAL
    ========================================= */

    previousButton.addEventListener("click", () => {

        pausePlayback();

        move(-1);

    });


    nextButton.addEventListener("click", () => {

        pausePlayback();

        move(1);

    });


    playbackButton.addEventListener("click", () => {

        paused = !paused;

        updateControls();

    });


    // Pausa temporariamente durante o uso do mouse.
    container.addEventListener("pointerenter", event => {

        if (event.pointerType === "mouse") {

            hovered = true;

        }

    });


    container.addEventListener("pointerleave", event => {

        if (event.pointerType === "mouse") {

            hovered = false;

        }

    });


    // Pausa a reprodução quando o visitante
    // interage com a área dos imóveis.
    track.addEventListener("pointerdown", () => {

        pausePlayback();

    });


    // Evita mover os cards enquanto o usuário
    // navega por eles utilizando o teclado.
    track.addEventListener("focusin", () => {

        pausePlayback();

    });


    track.addEventListener("keydown", event => {

        if (event.target !== track) return;

        if (event.key === "ArrowRight") {

            event.preventDefault();

            pausePlayback();

            move(1);

        }

        if (event.key === "ArrowLeft") {

            event.preventDefault();

            pausePlayback();

            move(-1);

        }

    });


    /* =========================================
       OBSERVADORES
    ========================================= */

    const resizeObserver = new ResizeObserver(() => {

        updateControls();

    });

    resizeObserver.observe(track);


    // Identifica se o carrossel está visível na tela.
    const intersectionObserver = new IntersectionObserver(
        entries => {

            visible = entries[0].isIntersecting;

        },
        {

            threshold: 0.25

        }
    );

    intersectionObserver.observe(track);


    reducedMotion.addEventListener(
        "change",
        updateControls
    );


    /* =========================================
       ATUALIZAÇÃO DO CONTEÚDO
    ========================================= */

    function refresh() {

        track.scrollLeft = 0;

        updateControls();

    }


    refresh();

    return {

        refresh

    };

}