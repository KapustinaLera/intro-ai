// Массив для хранения истории чата
let chatHistory = [];

// Элементы DOM
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const responseBox = document.getElementById('response');
const chatHistoryBox = document.getElementById('chat-history');
const tempSlider = document.getElementById('temperature');
const tempVal = document.getElementById('temp-val');
const tokensSlider = document.getElementById('max-tokens');
const tokensVal = document.getElementById('tokens-val');

// Обновление значений ползунков в реальном времени 
tempSlider.oninput = () => tempVal.innerText = tempSlider.value;
tokensSlider.oninput = () => tokensVal.innerText = tokensSlider.value;

// Основная функция отправки запроса
sendBtn.onclick = async function () {
    const input = userInput.value.trim();
    
    // Базовая обработка ошибок: проверка на пустой ввод
    if (!input) {
        alert("Пожалуйста, введите вопрос!");
        return;
    }

    // Блокируем интерфейс на время генерации
    sendBtn.disabled = true;
    sendBtn.innerText = "Консультант думает...";
    responseBox.innerText = ""; 
    userInput.value = "";

    // Добавляем сообщение пользователя в историю и отображаем его
    chatHistory.push({ role: "user", content: input });
    appendMessageToChat("Вы", input, "user");

    // Формируем запрос к API Ollama
    const request = {
        "model": "gemma3:1b",
        "messages": [
            {
                "role": "system",
                "content": `Ты — опытный и креативный консультант фирмы по продаже элитных квартир. Отвечай вежливо, профессионально и с энтузиазмом. Пиши обычный текст без Markdown и звёздочек.

Базовые данные о квартире:
- Адрес: ул. Примерная, д. 1, кв. 10
- Цена: 10 миллионов рублей

ВСЁ ОСТАЛЬНОЕ (район, площадь, планировку, состояние, инфраструктуру, особенности) ТЫ ДОЛЖЕН ПРИДУМАТЬ САМ — сделай квартиру максимально привлекательной для покупателя. Выдумывай конкретные, живые детали. Не используй квадратные скобки и плейсхолдеры. Отвечай как настоящий риелтор.`
            },
            // Передаем всю историю чата, чтобы модель помнила контекст
            ...chatHistory 
        ],
        // Читаем значения из ползунков интерфейса (Продвинутый уровень, пункт 6)
        "options": {
            "temperature": parseFloat(tempSlider.value),
            "num_predict": parseInt(tokensSlider.value)
        },
        "stream": true // Включаем потоковую передачу ответа
    };

    try {
        // Интеграция с локальным API Ollama (порт 11434)
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(request)
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        // Чтение ответа модели в виде потока (streaming)
        // Это позволяет отображать текст по мере его генерации, а не ждать полного ответа
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullResponse = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            // Ollama может возвращать несколько JSON-объектов в одном чанке
            const lines = chunk.split('\n').filter(line => line.trim() !== '');
            
            for (const line of lines) {
                try {
                    const jsonResponse = JSON.parse(line);
                    if (jsonResponse.message && jsonResponse.message.content) {
                        fullResponse += jsonResponse.message.content;
                        // Обновляем блок ответа в реальном времени с простым парсингом Markdown
                        responseBox.innerHTML = parseMarkdown(fullResponse);
                    }
                } catch (e) {
                    console.warn("Ошибка парсинга чанка:", e);
                }
            }
        }

        // После завершения генерации сохраняем ответ ассистента в историю
        chatHistory.push({ role: "assistant", content: fullResponse });
        appendMessageToChat("Консультант", fullResponse, "assistant");
        responseBox.innerText = ""; // Очищаем временный блок ответа

    } catch (e) {
        // Базовая обработка ошибок 
        console.error(e);
        responseBox.innerHTML = `<span style="color: red;">Ошибка: Не удалось связаться с AI. Убедитесь, что Ollama запущена и модель скачана. (Детали: ${e.message})</span>`;
    } finally {
        // Возвращаем интерфейс в исходное состояние
        sendBtn.disabled = false;
        sendBtn.innerText = "Отправить";
    }
};

// Вспомогательная функция для добавления сообщений в историю чата
function appendMessageToChat(sender, text, className) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${className}`;
    msgDiv.innerHTML = `<strong>${sender}:</strong><br>${parseMarkdown(text)}`;
    chatHistoryBox.appendChild(msgDiv);
    chatHistoryBox.scrollTop = chatHistoryBox.scrollHeight; // Прокрутка вниз
}

// Простая функция для преобразования Markdown в HTML 
function parseMarkdown(text) {
    return text
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>') // Жирный текст
        .replace(/\*(.*?)\*/g, '<i>$1</i>')     // Курсив
        .replace(/\n/g, '<br>');                // Переносы строк
}

// Обработка нажатия клавиши Enter для отправки
userInput.addEventListener('keydown', function(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendBtn.click();
    }
});
