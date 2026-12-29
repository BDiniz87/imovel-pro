// Estruturas SVG utilizadas nas características dos imóveis.
const iconMarkup = {

    land: `
        <rect x="7" y="7" width="14" height="14" rx=".5"/>
        <path d="M7 3h14M7 2v2M21 2v2
                 M3 7v14M2 7h2M2 21h2"/>
    `,

    built: `
        <path d="m3 10 9-7 9 7"/>
        <path d="M5 9v12h14V9"/>
        <path d="M10 21v-7h4v7"/>
    `,

    private: `
        <path d="m3 17 14-14 4 4L7 21z"/>
        <path d="m8 12 2 2
                 m2-6 2 2
                 m-10 6 2 2"/>
    `,

    bedrooms: `
        <path d="M3 8v13M21 13v8M3 17h18"/>
        <rect x="3" y="9" width="7" height="5" rx="1"/>
        <path d="M10 11h8a3 3 0 0 1 3 3v3H3"/>
    `,

    suites: `
        <path d="M5 21V4h14v17"/>
        <path d="m5 4 10 2v15H5"/>
        <circle cx="12" cy="13" r=".7"/>
    `,

    bathrooms: `
        <path d="M3 12h18"/>
        <path d="M5 12V5a2 2 0 0 1 4 0v1"/>
        <path d="M4 12v3a5 5 0 0 0 5 5h6
                 a5 5 0 0 0 5-5v-3"/>
        <path d="m7 20-1 2m11-2 1 2"/>
    `,

    parking: `
        <path d="m5 11 2-6h10l2 6"/>
        <rect x="3" y="11" width="18" height="7" rx="2"/>
        <path d="M5 18v2M19 18v2M7 14h2M15 14h2"/>
    `,

    rooms: `
        <rect x="3" y="3" width="18" height="18" rx="1"/>
        <path d="M12 3v8M12 15v6M3 12h5M16 12h5"/>
    `,

    halfBathrooms: `
        <path d="M5 11V5a3 3 0 0 1 6 0v2"/>
        <path d="M11 7h3M3 11h18"/>
        <path d="M4 11v2a5 5 0 0 0 5 5h6
                a5 5 0 0 0 5-5v-2"/>
        <path d="M10 18v3m4-3v3M8 21h8"/>
    `,

    floor: `
        <path d="M3 20h5v-5h5v-5h8"/>
        <path d="M3 20h18M21 10v10"/>
        <path d="M14 7l5-5M15 2h4v4"/>
    `,

    check: `
        <path d="m5 12 4 4L19 6"/>
    `

};


// Cria um ícone SVG a partir de uma estrutura conhecida.
export function createPropertyIcon(name) {

    const svg = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "property-icon");

    svg.innerHTML = iconMarkup[name] ?? "";

    return svg;

}