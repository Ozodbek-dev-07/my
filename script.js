// Elements
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const menuBtn = document.getElementById('menuBtn');
const newChatBtn = document.getElementById('newChatBtn');
const messagesDiv = document.getElementById('messages');
const welcomeScreen = document.getElementById('welcomeScreen');
const chatContainer = document.getElementById('chatContainer');
const sidebar = document.getElementById('sidebar');
const chatHistory = document.getElementById('chatHistory');
const sendIcon = document.getElementById('sendIcon');
const loader = document.getElementById('loader');

// API Configuration
const API_URL = 'http://localhost:3000/api/chat';

// State
let conversationHistory = [];
let chatSessions = [];
let currentChatId = null;

// Initialize
init();

function init() {
    loadChatSessions();
    setupEventListeners();
    messageInput.focus();
}

// Setup event listeners
function setupEventListeners() {
    // Auto-resize textarea
    messageInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 200) + 'px';
    });

    // Send on Enter
    messageInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Send button
    sendBtn.addEventListener('click', sendMessage);

    // Menu button
    menuBtn.addEventListener('click', toggleSidebar);

    // New chat button
    newChatBtn.addEventListener('click', startNewChat);

    // Suggestion cards
    document.querySelectorAll('.suggestion-card').forEach(card => {
        card.addEventListener('click', function() {
            const prompt = this.dataset.prompt;
            messageInput.value = prompt;
            sendMessage();
        });
    });
}

// Toggle sidebar
function toggleSidebar() {
    sidebar.classList.toggle('hidden');
}

// Start new chat
function startNewChat() {
    if (conversationHistory.length > 0) {
        saveCurrentChat();
    }
    
    conversationHistory = [];
    currentChatId = null;
    messagesDiv.innerHTML = '';
    welcomeScreen.style.display = 'flex';
    messageInput.value = '';
    messageInput.focus();
    
    // Update active chat
    document.querySelectorAll('.chat-item').forEach(item => {
        item.classList.remove('active');
    });
}

// Send message
async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message || sendBtn.disabled) return;
    
    // Hide welcome screen
    if (welcomeScreen) {
        welcomeScreen.style.display = 'none';
    }
    
    // Create new chat if needed
    if (!currentChatId) {
        currentChatId = Date.now().toString();
    }
    
    // Add user message
    addMessage('user', message);
    
    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    
    // Disable send button
    sendBtn.disabled = true;
    sendBtn.classList.add('loading');
    
    // Add to history
    conversationHistory.push({ role: 'user', content: message });
    
    try {
        // Call API
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: message,
                history: conversationHistory
            })
        });
        
        if (!response.ok) {
            throw new Error('Server xatolik qaytardi');
        }
        
        const data = await response.json();
        
        // Add assistant response
        addMessage('assistant', data.response);
        
        // Add to history
        conversationHistory.push({ role: 'assistant', content: data.response });
        
        // Save chat
        saveCurrentChat();
        
    } catch (error) {
        console.error('Error:', error);
        addMessage('assistant', 'Kechirasiz, xatolik yuz berdi. Iltimos, qaytadan urinib ko\'ring.');
    } finally {
        // Enable send button
        sendBtn.disabled = false;
        sendBtn.classList.remove('loading');
        messageInput.focus();
    }
}

// Add message to UI
function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = role === 'user' ? '👤' : '🤖';
    
    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    messageContent.innerHTML = formatMessage(content);
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(messageContent);
    
    messagesDiv.appendChild(messageDiv);
    
    // Scroll to bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Format message
function formatMessage(text) {
    // Escape HTML
    text = text.replace(/&/g, '&amp;')
               .replace(/</g, '&lt;')
               .replace(/>/g, '&gt;');
    
    // Code blocks
    text = text.replace(/```(\w+)?\n([\s\S]*?)```/g, function(match, lang, code) {
        return `<pre><code>${code.trim()}</code></pre>`;
    });
    
    // Inline code
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Bold
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Italic
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    
    // Line breaks
    text = text.replace(/\n/g, '<br>');
    
    // Lists
    text = text.replace(/^- (.+)$/gm, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    return text;
}

// Save current chat
function saveCurrentChat() {
    if (!currentChatId || conversationHistory.length === 0) return;
    
    const existingIndex = chatSessions.findIndex(chat => chat.id === currentChatId);
    const firstMessage = conversationHistory[0].content;
    const title = firstMessage.length > 30 ? firstMessage.substring(0, 30) + '...' : firstMessage;
    
    const chatData = {
        id: currentChatId,
        title: title,
        history: conversationHistory,
        timestamp: Date.now()
    };
    
    if (existingIndex >= 0) {
        chatSessions[existingIndex] = chatData;
    } else {
        chatSessions.unshift(chatData);
    }
    
    // Save to localStorage
    localStorage.setItem('chatSessions', JSON.stringify(chatSessions));
    
    // Update sidebar
    updateChatHistory();
}

// Load chat sessions
function loadChatSessions() {
    const saved = localStorage.getItem('chatSessions');
    if (saved) {
        chatSessions = JSON.parse(saved);
        updateChatHistory();
    }
}

// Update chat history in sidebar
function updateChatHistory() {
    chatHistory.innerHTML = '';
    
    chatSessions.forEach(chat => {
        const chatItem = document.createElement('div');
        chatItem.className = 'chat-item';
        if (chat.id === currentChatId) {
            chatItem.classList.add('active');
        }
        chatItem.textContent = chat.title;
        chatItem.onclick = () => loadChat(chat.id);
        chatHistory.appendChild(chatItem);
    });
}

// Load specific chat
function loadChat(chatId) {
    const chat = chatSessions.find(c => c.id === chatId);
    if (!chat) return;
    
    currentChatId = chatId;
    conversationHistory = chat.history;
    
    // Clear messages
    messagesDiv.innerHTML = '';
    welcomeScreen.style.display = 'none';
    
    // Display messages
    conversationHistory.forEach(msg => {
        addMessage(msg.role, msg.content);
    });
    
    // Update active chat
    updateChatHistory();
}

// Auto-focus input
window.addEventListener('load', () => {
    messageInput.focus();
});