(function() {
    const script = document.currentScript;
    const businessId = script.getAttribute('data-business-id');
    const apiBaseUrl = script.getAttribute('data-api-url') || 'https://api.receptionist.yourdomain.com';
    const position = script.getAttribute('data-position') || 'bottom-right';

    if (!businessId) {
        console.error('KWD Receptionist: Missing data-business-id');
        return;
    }

    class AIReceptionist {
        constructor() {
            this.businessId = businessId;
            this.isOpen = false;
            this.history = [];
            this.sessionId = this.getOrCreateSessionId();
            this.config = {
                name: 'Sarah',
                businessName: 'Our Business',
                primaryColor: '#007bff',
                welcomeMessage: 'Hi! I\'m Sarah. How can I help you today?',
                autoOpen: true,
                autoOpenDelay: 3,
                collectLead: false,
                allowedUrls: [],
                avatar: null
            };
            this.init();
        }

        getOrCreateSessionId() {
            let sid = localStorage.getItem(`kwd_sid_${this.businessId}`);
            if (!sid) {
                sid = 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
                localStorage.setItem(`kwd_sid_${this.businessId}`, sid);
            }
            return sid;
        }

        async init() {
            await this.fetchConfig();
            
            if (this.config.allowedUrls && this.config.allowedUrls.length > 0) {
                const currentUrl = window.location.href;
                const isAllowed = this.config.allowedUrls.some(url => currentUrl.includes(url));
                if (!isAllowed) return;
            }

            this.render();
            this.setupListeners();
            
            if (this.config.autoOpen) {
                setTimeout(() => {
                    if (!this.isOpen) this.open();
                }, this.config.autoOpenDelay * 1000);
            }
        }

        async fetchConfig() {
            try {
                const response = await fetch(`${apiBaseUrl}/api/config/${this.businessId}`);
                if (response.ok) {
                    const remoteConfig = await response.json();
                    this.config = { ...this.config, ...remoteConfig };
                }
            } catch (e) {
                console.warn('KWD Receptionist: Could not fetch config, using defaults');
            }
        }

        render() {
            this.container = document.createElement('div');
            this.container.id = 'kwd-receptionist-widget';
            document.body.appendChild(this.container);

            this.shadow = this.container.attachShadow({ mode: 'open' });
            
            const style = document.createElement('style');
            style.textContent = this.getStyles();
            this.shadow.appendChild(style);

            this.widgetWrapper = document.createElement('div');
            this.widgetWrapper.className = 'widget-wrapper';
            this.widgetWrapper.innerHTML = this.getTemplate();
            this.shadow.appendChild(this.widgetWrapper);

            this.chatButton = this.shadow.querySelector('.chat-button');
            this.chatWindow = this.shadow.querySelector('.chat-window');
            this.messageInput = this.shadow.querySelector('.message-input');
            this.sendButton = this.shadow.querySelector('.send-button');
            this.messageList = this.shadow.querySelector('.message-list');
            this.closeButton = this.shadow.querySelector('.close-button');
            this.typingIndicator = this.shadow.querySelector('.typing-indicator');

            this.addMessage('bot', this.config.welcomeMessage);
            
            if (this.config.collectLead && !localStorage.getItem(`kwd_lead_captured_${this.businessId}`)) {
                this.showLeadForm();
            }
        }

        getStyles() {
            const pos = position.split('-');
            const vertical = pos[0] === 'top' ? 'top' : 'bottom';
            const horizontal = pos[1] === 'left' ? 'left' : 'right';

            return `
                :host {
                    --primary-color: ${this.config.primaryColor};
                    --bg-color: #ffffff;
                    --text-color: #1a1a1a;
                    --bot-msg-bg: #f0f2f5;
                    --user-msg-bg: var(--primary-color);
                    --user-msg-text: #ffffff;
                    --input-bg: #ffffff;
                    --input-border: #e4e6eb;
                    --shadow: 0 12px 28px 0 rgba(0, 0, 0, 0.2), 0 2px 4px 0 rgba(0, 0, 0, 0.1);
                    --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                }

                @media (prefers-color-scheme: dark) {
                    :host {
                        --bg-color: #242526;
                        --text-color: #e4e6eb;
                        --bot-msg-bg: #3a3b3c;
                        --input-bg: #3a3b3c;
                        --input-border: #3e4042;
                    }
                }

                .widget-wrapper {
                    position: fixed;
                    ${vertical}: 20px;
                    ${horizontal}: 20px;
                    z-index: 2147483647;
                    font-family: var(--font-family);
                    display: flex;
                    flex-direction: column;
                    align-items: ${horizontal === 'right' ? 'flex-end' : 'flex-start'};
                }

                .chat-button {
                    height: 56px;
                    border-radius: 28px;
                    background-color: var(--primary-color);
                    box-shadow: var(--shadow);
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: transform 0.2s cubic-bezier(.25,.1,.25,1), box-shadow 0.2s;
                    border: none;
                    padding: 0 20px;
                    color: #ffffff;
                    gap: 12px;
                }

                .chat-button:hover {
                    transform: scale(1.05);
                    box-shadow: 0 16px 32px 0 rgba(0, 0, 0, 0.2);
                }

                .chat-button svg {
                    width: 24px;
                    height: 24px;
                    fill: currentColor;
                }

                .avatar {
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    object-fit: cover;
                    border: 2px solid #ffffff;
                }

                .chat-button-label {
                    font-weight: 600;
                    font-size: 15px;
                }

                .chat-window {
                    position: absolute;
                    ${vertical}: 72px;
                    ${horizontal}: 0;
                    width: 380px;
                    height: 600px;
                    max-height: calc(100vh - 120px);
                    background-color: var(--bg-color);
                    border-radius: 16px;
                    box-shadow: var(--shadow);
                    display: none;
                    flex-direction: column;
                    overflow: hidden;
                    transition: opacity 0.3s, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    opacity: 0;
                    transform: translateY(${vertical === 'bottom' ? '20px' : '-20px'});
                }

                .chat-window.open {
                    display: flex;
                    opacity: 1;
                    transform: translateY(0);
                }

                .chat-header {
                    padding: 20px;
                    background-color: var(--primary-color);
                    color: #ffffff;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }

                .chat-header-info h3 {
                    margin: 0;
                    font-size: 18px;
                    font-weight: 600;
                }

                .chat-header-info span {
                    font-size: 13px;
                    opacity: 0.9;
                }

                .close-button {
                    cursor: pointer;
                    background: rgba(255,255,255,0.2);
                    border: none;
                    color: #ffffff;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                    transition: background 0.2s;
                }

                .close-button:hover {
                    background: rgba(255,255,255,0.3);
                }

                .message-list {
                    flex: 1;
                    padding: 20px;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }

                .message {
                    max-width: 85%;
                    padding: 12px 16px;
                    border-radius: 18px;
                    font-size: 14px;
                    line-height: 1.5;
                    word-wrap: break-word;
                }

                .message.bot {
                    align-self: flex-start;
                    background-color: var(--bot-msg-bg);
                    color: var(--text-color);
                    border-bottom-left-radius: 4px;
                }

                .message.user {
                    align-self: flex-end;
                    background-color: var(--user-msg-bg);
                    color: var(--user-msg-text);
                    border-bottom-right-radius: 4px;
                }

                .lead-form {
                    padding: 15px;
                    background-color: var(--bot-msg-bg);
                    border-radius: 12px;
                    margin-top: 10px;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    border: 1px solid var(--input-border);
                }

                .lead-form input {
                    padding: 8px 12px;
                    border-radius: 6px;
                    border: 1px solid var(--input-border);
                    background-color: var(--input-bg);
                    color: var(--text-color);
                    font-size: 14px;
                }

                .lead-form button {
                    padding: 8px;
                    border-radius: 6px;
                    border: none;
                    background-color: var(--primary-color);
                    color: #ffffff;
                    cursor: pointer;
                    font-weight: 600;
                    transition: opacity 0.2s;
                }

                .lead-form button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .message-time {
                    font-size: 11px;
                    margin-top: 4px;
                    opacity: 0.6;
                }

                .typing-indicator {
                    display: none;
                    padding: 12px 16px;
                    background-color: var(--bot-msg-bg);
                    border-radius: 18px;
                    border-bottom-left-radius: 4px;
                    align-self: flex-start;
                    gap: 4px;
                    margin: 0 0 16px 20px;
                }

                .typing-indicator span {
                    width: 8px;
                    height: 8px;
                    background-color: #888;
                    border-radius: 50%;
                    animation: bounce 1.4s infinite ease-in-out both;
                }

                .typing-indicator span:nth-child(1) { animation-delay: -0.32s; }
                .typing-indicator span:nth-child(2) { animation-delay: -0.16s; }

                @keyframes bounce {
                    0%, 80%, 100% { transform: scale(0); }
                    40% { transform: scale(1.0); }
                }

                .input-area {
                    padding: 20px;
                    background-color: var(--bg-color);
                    border-top: 1px solid var(--input-border);
                    display: flex;
                    gap: 12px;
                }

                .message-input {
                    flex: 1;
                    background-color: var(--input-bg);
                    border: 1px solid var(--input-border);
                    color: var(--text-color);
                    border-radius: 24px;
                    padding: 10px 16px;
                    outline: none;
                    font-size: 14px;
                }

                .send-button {
                    background-color: var(--primary-color);
                    color: #ffffff;
                    border: none;
                    border-radius: 50%;
                    width: 40px;
                    height: 40px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                @media (max-width: 480px) {
                    .chat-window {
                        width: 100vw;
                        height: 100vh;
                        max-height: 100vh;
                        ${vertical}: 0;
                        ${horizontal}: 0;
                        position: fixed;
                        border-radius: 0;
                    }
                }
            `;
        }

        getTemplate() {
            const avatarHtml = this.config.avatar 
                ? `<img src="${this.config.avatar}" class="avatar" alt="${this.config.name}">`
                : `<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>`;

            return `
                <div class="chat-window" role="dialog" aria-label="Chat with ${this.config.name}">
                    <div class="chat-header">
                        <div class="chat-header-info">
                            <h3>${this.config.name}</h3>
                            <span>Receptionist at ${this.config.businessName}</span>
                        </div>
                        <button class="close-button" aria-label="Minimize chat">&times;</button>
                    </div>
                    <div class="message-list" role="log"></div>
                    <div class="typing-indicator">
                        <span></span><span></span><span></span>
                    </div>
                    <div class="input-area">
                        <input type="text" class="message-input" placeholder="Ask a question..." aria-label="Type your message">
                        <button class="send-button" aria-label="Send message">
                            <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                        </button>
                    </div>
                </div>
                <button class="chat-button" aria-label="Open chat">
                    ${avatarHtml}
                    <span class="chat-button-label">Chat with us</span>
                </button>
            `;
        }

        setupListeners() {
            this.chatButton.addEventListener('click', () => this.toggle());
            this.closeButton.addEventListener('click', () => this.close());
            this.sendButton.addEventListener('click', () => this.sendMessage());
            this.messageInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessage();
            });
            window.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.isOpen) this.close();
            });
        }

        toggle() {
            this.isOpen ? this.close() : this.open();
        }

        open() {
            this.isOpen = true;
            this.chatWindow.style.display = 'flex';
            setTimeout(() => {
                this.chatWindow.classList.add('open');
                this.chatButton.style.opacity = '0';
                this.chatButton.style.pointerEvents = 'none';
                this.messageInput.focus();
            }, 10);
        }

        close() {
            this.isOpen = false;
            this.chatWindow.classList.remove('open');
            this.chatButton.style.opacity = '1';
            this.chatButton.style.pointerEvents = 'auto';
            setTimeout(() => {
                this.chatWindow.style.display = 'none';
            }, 300);
        }

        addMessage(role, text) {
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const messageEl = document.createElement('div');
            messageEl.className = `message ${role}`;
            messageEl.innerHTML = `
                <div class="message-content">${this.escapeHtml(text)}</div>
                <div class="message-time">${time}</div>
            `;
            this.messageList.appendChild(messageEl);
            this.messageList.scrollTop = this.messageList.scrollHeight;
            this.history.push({ role, content: text, timestamp: new Date().toISOString() });
        }

        showLeadForm() {
            const formEl = document.createElement('div');
            formEl.className = 'lead-form';
            formEl.innerHTML = `
                <p style="margin: 0 0 10px 0; font-size: 14px;">Please leave your contact info so we can better assist you:</p>
                <input type="text" placeholder="Your Name" class="lead-name" required>
                <input type="email" placeholder="Your Email" class="lead-email" required>
                <button class="lead-submit">Submit</button>
            `;
            this.messageList.appendChild(formEl);
            this.messageList.scrollTop = this.messageList.scrollHeight;

            const submitBtn = formEl.querySelector('.lead-submit');
            const nameInput = formEl.querySelector('.lead-name');
            const emailInput = formEl.querySelector('.lead-email');

            submitBtn.addEventListener('click', async () => {
                const name = nameInput.value.trim();
                const email = emailInput.value.trim();

                if (!name || !email) {
                    alert('Please fill in both name and email.');
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.textContent = 'Sending...';

                const success = await this.captureLead({ name, email });
                if (success) {
                    formEl.innerHTML = '<p style="margin: 0; color: #4CAF50; font-size: 14px;">Thanks! We\'ll be in touch.</p>';
                    localStorage.setItem(`kwd_lead_captured_${this.businessId}`, 'true');
                    setTimeout(() => formEl.remove(), 3000);
                } else {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Submit';
                    alert('Something went wrong. Please try again.');
                }
            });
        }

        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        showTyping() {
            this.typingIndicator.style.display = 'flex';
            this.messageList.scrollTop = this.messageList.scrollHeight;
        }

        hideTyping() {
            this.typingIndicator.style.display = 'none';
        }

        async sendMessage() {
            const text = this.messageInput.value.trim();
            if (!text) return;

            this.messageInput.value = '';
            this.addMessage('user', text);
            this.showTyping();

            try {
                const response = await fetch(`${apiBaseUrl}/api/chat`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        business_id: this.businessId,
                        session_id: this.sessionId,
                        message: text
                    })
                });

                if (!response.ok) throw new Error('API Error');

                const data = await response.json();
                this.hideTyping();
                this.addMessage('bot', data.response);
                
                if (data.collectLead) {
                    // Logic to show lead capture form if needed
                }
            } catch (e) {
                console.error('KWD Receptionist Error:', e);
                this.hideTyping();
                this.addMessage('bot', "I'm sorry, I'm having trouble connecting right now. Can I take your name and email so someone can get back to you?");
            }
        }

        async captureLead(leadData) {
            try {
                const lastUserMsg = this.history.filter(m => m.role === 'user').pop();
                const response = await fetch(`${apiBaseUrl}/api/leads`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        business_id: this.businessId,
                        session_id: this.sessionId,
                        message: lastUserMsg ? lastUserMsg.content : '',
                        ...leadData
                    })
                });
                return response.ok;
            } catch (e) {
                console.error('KWD Receptionist Lead Error:', e);
                return false;
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => new AIReceptionist());
    } else {
        new AIReceptionist();
    }
})();
