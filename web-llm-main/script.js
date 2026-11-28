document.getElementById('send-btn').onclick = async function () {
  const input = document.getElementById('user-input').value;
  document.getElementById('response').innerText = "Консультант думает...";

  request = {
    "model": "gemma3:1b",
    "messages": [
        {
            "role": "system",
            "content": `Ты — опытный и креативный консультант фирмы по продаже элитных квартир. Отвечай вежливо, профессионально и с энтузиазмом. Пиши обычный текст без Markdown и звёздочек.

Базовые данные о квартире:
- Адрес: ул. Примерная, д. 1, кв. 10
- Цена: 10 миллионов рублей

ВСЁ ОСТАЛЬНОЕ (район, площадь, планировку, состояние, инфраструктуру, особенности) ТЫ ДОЛЖЕН ПРИДУМАТЬ САМ — сделай квартиру максимально привлекательной для покупателя. Выдумывай конкретные, живые детали: название района, метраж, этаж, тип ремонта, что рядом находится. Не используй квадратные скобки и плейсхолдеры вроде "[укажите...]". Отвечай как настоящий риелтор, который знает этот объект вдоль и поперёк.`
        },
        {
            "role": "user",
            "content": `${input}`
        }
    ],
    "max_tokens": 300,
    "temperature": 0.8
  }

  // Пример интеграции с ollama AI
  try {
    const response = await fetch('http://localhost:11434/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
    });

    const reader = response.body.getReader();
    let result = '';
    document.getElementById('response').innerText = '';
    const decoder = new TextDecoder();
    
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        try {
            let chunk = decoder.decode(value, { stream: true });
            let response_chunk = JSON.parse(chunk);
            if (response_chunk.message && response_chunk.message.content) {
                result += response_chunk.message.content;
                
                // Преобразуем Markdown в HTML
                let htmlResult = result
                    .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
                    .replace(/\*(.*?)\*/g, '<i>$1</i>')
                    .replace(/\n/g, '<br>');
                
                document.getElementById('response').innerHTML = htmlResult;
            }
        } catch (e) {
            console.log(e);
        }
    }
} catch (e) {
    document.getElementById('response').innerText = "Error contacting AI service.";
    console.log(e);
}
};

// Обработка нажатия клавиши Enter для ввода в textarea
document.getElementById('user-input').addEventListener('keydown', function(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    document.getElementById('send-btn').click();
  }
});