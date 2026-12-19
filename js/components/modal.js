// Ícones utilizados pelos modais.
const modalIcons = {
    confirm: `
        <circle cx="12" cy="12" r="10"/>
        <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/>
        <path d="M12 17h.01"/>
    `,

    danger: `
        <path d="M3 6h18"/>
        <path d="M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6"/>
        <path d="M9 6V3h6v3"/>
        <path d="M10 11v6"/>
        <path d="M14 11v6"/>
    `,

    prompt: `
        <path d="m16 3 5 5L8 21H3v-5Z"/>
        <path d="m13 6 5 5"/>
    `
};

// Controla a janela atualmente aberta.
let activeDialog = null;

// Cria e exibe um modal reutilizável.
function openModal(options) {

    // Evita a abertura simultânea de modais.
    if (activeDialog) {
        return Promise.resolve(null);
    }

    return new Promise((resolve) => {

        const previousFocus = document.activeElement;

        const dialog = document.createElement('dialog');

        dialog.className = 'app-modal';

        // Estrutura estática do modal.
        dialog.innerHTML = `
            <form class="modal-form">

                <div class="modal-header">
                    <span class="modal-icon"
                        aria-hidden="true"></span>

                    <h2 class="modal-title"
                        id="modal-title"></h2>

                    <button type="button"
                            class="modal-close"
                            aria-label="Fechar janela">
                        ×
                    </button>
                </div>

                <p class="modal-description"
                   id="modal-description"></p>

                <div class="modal-field" hidden>
                    <label for="modal-input"
                           class="modal-label"></label>

                    <input id="modal-input"
                           class="modal-input">

                    <p class="modal-error"
                        id="modal-error"
                        aria-live="polite"></p>
                </div>

                <div class="modal-actions">
                    <button type="button"
                            class="modal-btn modal-cancel">
                        Cancelar
                    </button>

                    <button type="submit"
                            class="modal-btn modal-confirm">
                    </button>
                </div>

            </form>
        `;

        dialog.setAttribute(
            'aria-labelledby',
            'modal-title'
        );

        dialog.setAttribute(
            'aria-describedby',
            'modal-description'
        );

        const form = dialog.querySelector('.modal-form');
        const icon = dialog.querySelector('.modal-icon');
        const title = dialog.querySelector('.modal-title');
        const description = dialog.querySelector('.modal-description');

        const field = dialog.querySelector('.modal-field');
        const label = dialog.querySelector('.modal-label');
        const input = dialog.querySelector('.modal-input');
        const errorMessage = dialog.querySelector('.modal-error');

        const closeBtn = dialog.querySelector('.modal-close');
        const cancelBtn = dialog.querySelector('.modal-cancel');
        const confirmBtn = dialog.querySelector('.modal-confirm');

        const isPrompt = options.mode === 'prompt';
        const isDanger = options.variant === 'danger';
        const isAlert = options.mode === 'alert';

        cancelBtn.hidden = isAlert;

        // Preenche os textos com segurança.
        title.textContent = options.title;
        description.textContent = options.message || '';

        confirmBtn.textContent =
            options.confirmText || 'Confirmar';

        cancelBtn.textContent =
            options.cancelText || 'Cancelar';

        // Define o ícone da operação.
        const iconType = isDanger
            ? 'danger'
            : isPrompt ? 'prompt' : 'confirm';

        icon.innerHTML = `
            <svg width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                ${modalIcons[iconType]}
            </svg>
        `;

        if (isDanger) {
            dialog.classList.add('modal-danger');
        }

        // Configura o campo de entrada.
        if (isPrompt) {
            field.hidden = false;

            label.textContent =
                options.label || 'Informação';

            input.type = options.inputType || 'text';
            input.placeholder = options.placeholder || '';
            input.value = options.value || '';
            input.autocomplete = options.autocomplete || 'off';

            input.setAttribute(
                'aria-describedby',
                'modal-description modal-error'
            );
        }

        let result = null;

        function finish(value) {
            result = value;

            if (dialog.open) {
                dialog.close();
            }
        }

        // Confirmação do formulário.
        form.addEventListener('submit', event => {
            event.preventDefault();

            if (!isPrompt) {
                finish(true);
                return;
            }

            const value = input.value.trim();

            // Validação obrigatória.
            if (!value) {
                errorMessage.textContent =
                    'Preencha este campo.';

                input.setAttribute('aria-invalid', 'true');
                input.focus();

                return;
            }

            // Validação personalizada opcional.
            if (typeof options.validate === 'function') {
                const validationError =
                    options.validate(value);

                if (validationError) {
                    errorMessage.textContent = validationError;

                    input.setAttribute('aria-invalid', 'true');
                    input.focus();

                    return;
                }
            }

            finish(value);
        });

        // Limpa a mensagem de erro durante a digitação.
        input.addEventListener('input', () => {
            errorMessage.textContent = '';
            input.removeAttribute('aria-invalid');
        });

        // Cancelamento pelos botões.
        closeBtn.addEventListener('click', () => {
            finish(null);
        });

        cancelBtn.addEventListener('click', () => {
            finish(null);
        });

        // Cancelamento pela tecla Esc.
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            finish(null);
        });

        // Remove o modal após seu fechamento.
        dialog.addEventListener('close', () => {
            dialog.remove();

            activeDialog = null;

            if (previousFocus?.isConnected) {
                previousFocus.focus();
            }

            resolve(result);

        }, { once: true });

        document.body.appendChild(dialog);

        activeDialog = dialog;

        dialog.showModal();

        // Prioriza o campo ou a opção mais segura.
        if (isPrompt) {
            input.focus();
            input.select();
        } else if (isAlert) {
            confirmBtn.focus();
        } else {
            cancelBtn.focus();
        }
    });
}

// Solicita uma informação ao usuário.
export function showPrompt(options) {
    return openModal({
        ...options,
        mode: 'prompt'
    });
}

// Solicita a confirmação de uma operação.
export async function showConfirm(options) {
    const result = await openModal({
        ...options,
        mode: 'confirm'
    });

    return result === true;
}

// Exibe uma informação que precisa ser lida pelo usuário.
export function showAlert(options) {

    return openModal({
        confirmText: "Entendi",
        ...options,
        mode: "alert"
    });

}
