// SVGs utilizados pelo seletor de tema.
const themeIcons = {

    moon: `
        <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
        >
            <path
                d="M15.5 2.5A9.7 9.7 0 1 0 21.5 17a9 9 0 0 1-6-14.5Z"
                fill="#facc68"
                stroke="#a66b13"
                stroke-width="0.8"
            />
        </svg>
    `,

    sun: `
        <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
            stroke="#f59e0b"
            stroke-width="2.4"
            stroke-linecap="round"
        >
            <circle
                cx="12"
                cy="12"
                r="5.8"
                fill="#fcd34d"
                stroke-width="1"
            />
            <path
                d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2
                   M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5
                   M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5"
                fill="none"
            />
        </svg>
    `

};


export function initTheme() {

    const themeToggle = document.getElementById("theme-toggle");

    if (!themeToggle) return;


    // Atualiza o tema e o controle visual.
    function applyTheme(isDark) {

        if (isDark) {

            document.documentElement.setAttribute(
                "data-theme",
                "dark"
            );

        } else {

            document.documentElement.removeAttribute(
                "data-theme"
            );

        }

        themeToggle.innerHTML = isDark
            ? themeIcons.sun
            : themeIcons.moon;

        const label = isDark
            ? "Ativar tema claro"
            : "Ativar tema escuro";

        themeToggle.setAttribute("aria-label", label);
        themeToggle.title = label;

    }


    // Prioriza a escolha salva; caso contrário, utiliza o sistema.
    function getPreferredTheme() {

        const savedTheme = localStorage.getItem("theme");

        if (savedTheme === "dark") return true;
        if (savedTheme === "light") return false;

        return window.matchMedia(
            "(prefers-color-scheme: dark)"
        ).matches;

    }


    applyTheme(getPreferredTheme());


    themeToggle.addEventListener("click", () => {

        const isDark =
            document.documentElement.getAttribute("data-theme")
            === "dark";

        const nextIsDark = !isDark;

        localStorage.setItem(
            "theme",
            nextIsDark ? "dark" : "light"
        );

        applyTheme(nextIsDark);

    });


    // Restaura o tema ao voltar para uma página em cache.
    window.addEventListener("pageshow", event => {

        if (event.persisted) {

            applyTheme(getPreferredTheme());

        }

    });

}