// Comodidades comuns a diferentes tipos de imóveis.
export const commonFeatures = [
    "Ar-condicionado",
    "Armários planejados",
    "Mobiliado",
    "Acessibilidade"
];

// Comodidades específicas por tipo de imóvel.
export const featuresByType = {

    casa: [
        "Piscina",
        "Churrasqueira",
        "Área gourmet",
        "Quintal",
        "Jardim",
        "Lavanderia",
        "Closet",
        "Varanda",
        "Edícula",
        "Energia solar",
        "Aquecimento solar",
        "Portão eletrônico"
    ],

    apartamento: [
        "Sacada",
        "Sacada gourmet",
        "Churrasqueira",
        "Closet",
        "Lavanderia",
        "Varanda",
        "Tela de proteção"
    ],

    terreno: [
        "Terreno plano",
        "Terreno murado",
        "Terreno de esquina",
        "Cercado",
        "Rede de água",
        "Rede de esgoto",
        "Energia elétrica",
        "Rua asfaltada"
    ],

    comercial: [
        "Recepção",
        "Copa",
        "Estacionamento",
        "Sistema de segurança",
        "Internet estruturada",
        "Entrada independente",
        "Mezanino",
        "Doca de carga e descarga"
    ]

};

// Infraestrutura compartilhada do condomínio.
export const condominiumFeatures = [
    "Portaria 24 horas",
    "Portaria remota",
    "Piscina",
    "Academia",
    "Salão de festas",
    "Churrasqueira",
    "Playground",
    "Elevador",
    "Quadra esportiva",
    "Espaço pet",
    "Espaço gourmet",
    "Segurança 24 horas",
    "Câmeras de segurança",
    "Estacionamento para visitantes"
];

// Retorna as comodidades aplicáveis ao tipo de imóvel.
export function getPropertyFeatures(type) {

    const specificFeatures = featuresByType[type] ?? [];

    if (type === "terreno") {
        return [...specificFeatures];
    }

    if (!Object.hasOwn(featuresByType, type)) {
        return [];
    }

    return [
        ...commonFeatures,
        ...specificFeatures
    ];
}