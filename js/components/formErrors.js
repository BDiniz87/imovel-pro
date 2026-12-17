// Exibe um resumo de erros e direciona o foco para ele.
export function showFormErrors(container, list, errors) {

    if (!errors.length) {
        clearFormErrors(container, list);
        return;
    }

    const items = errors.map(message => {
        const item = document.createElement("li");
        item.textContent = message;
        return item;
    });

    list.replaceChildren(...items);
    container.hidden = false;
    container.focus({ preventScroll: true });
    container.scrollIntoView({ block: "start", behavior: "instant" });
}

// Oculta o resumo e remove as mensagens anteriores.
export function clearFormErrors(container, list) {
    container.hidden = true;
    list.replaceChildren();
}
