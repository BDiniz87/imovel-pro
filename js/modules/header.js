import { siteConfig } from "../config.js";
import { initTheme } from "./theme.js";
import { initMenu } from "./menu.js";
import { updateFavoritesCount } from "./favorites.js";


// Define o nome e o destaque da marca.
function renderLogo(logo) {

    const { name, nameHighlight } = siteConfig.site;

    if (nameHighlight && name.endsWith(nameHighlight)) {

        const regularName = name.slice(
            0,
            -nameHighlight.length
        );

        const highlight = document.createElement("span");

        highlight.textContent = nameHighlight;

        logo.append(
            document.createTextNode(regularName),
            highlight
        );

    } else {

        logo.textContent = name;

    }

}


// Identifica o item ativo da navegação.
function setActiveNavigation(header) {

    let activePage = header.dataset.page;

    // Comprar e Alugar utilizam o mesmo arquivo HTML.
    if (activePage === "listings") {

        const params = new URLSearchParams(
            window.location.search
        );

        activePage = params.get("finalidade") === "aluguel"
            ? "rent"
            : "buy";

    }

    header.querySelectorAll("[data-nav]").forEach(link => {

        if (link.dataset.nav !== activePage) return;

        link.setAttribute("aria-current", "page");

        if (link.classList.contains("nav-link")) {

            link.classList.add("active");

        }

    });

}


// Constrói e inicializa o cabeçalho público.
export function initHeader() {

    const header = document.getElementById("site-header");

    const container = header?.querySelector(
        ".header-container"
    );

    if (!container || header.dataset.initialized === "true") {
        return;
    }

    container.innerHTML = `
        <a href="index.html" class="logo"></a>

        <button
            type="button"
            class="menu-toggle"
            id="menu-toggle"
            aria-label="Abrir menu"
            aria-expanded="false"
            aria-controls="nav"
        >
            ☰
        </button>

        <nav
            class="nav"
            id="nav"
            aria-label="Navegação principal"
        >
            <a
                href="index.html"
                class="nav-link"
                data-nav="home"
            >
                Início
            </a>

            <a
                href="imoveis.html?finalidade=venda"
                id="nav-buy"
                class="nav-link"
                data-nav="buy"
            >
                Comprar
            </a>

            <a
                href="imoveis.html?finalidade=aluguel"
                id="nav-rent"
                class="nav-link"
                data-nav="rent"
            >
                Alugar
            </a>

            <a
                href="sobre.html"
                class="nav-link"
                data-nav="about"
            >
                Sobre
            </a>

            <a
                href="contato.html"
                class="nav-link"
                data-nav="contact"
            >
                Contato
            </a>

            <a
                href="favoritos.html"
                class="favorites-link"
                data-nav="favorites"
                aria-label="Ver favoritos"
                title="Ver favoritos"
            >
                <span class="favorites-icon" aria-hidden="true">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/>
                    </svg>
                </span>

                <span class="favorites-text">Favoritos</span>

                <span
                    class="favorites-count"
                    id="favorites-count"
                    aria-hidden="true"
                >
                    0
                </span>
            </a>

            <button
                type="button"
                class="theme-toggle"
                id="theme-toggle"
                aria-label="Alternar tema"
            >
                🌙
            </button>
        </nav>
    `;

    renderLogo(container.querySelector(".logo"));

    setActiveNavigation(header);

    initTheme();

    initMenu();

    updateFavoritesCount();

    header.dataset.initialized = "true";

}