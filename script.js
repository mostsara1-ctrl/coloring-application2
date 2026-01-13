const mainInput = document.getElementById('mainInput');
const displayArea = document.getElementById('displayArea');
const colorFields = ['fatha', 'damma', 'kasra', 'sukun', 'sh_fatha', 'sh_damma', 'sh_kasra', 't_fatha', 't_damma', 't_kasra', 'mad', 'baseText'];

let originalHTMLState = ""; // لحفظ حالة الألوان قبل التظليل

// وظيفة حفظ واستعادة الإعدادات
function loadSettings() {
    const saved = localStorage.getItem('userSettings');
    if (saved) {
        const settings = JSON.parse(saved);
        if (settings.colors) colorFields.forEach(id => { if(document.getElementById(id)) document.getElementById(id).value = settings.colors[id] });
        document.getElementById('fontFamily').value = settings.font || "'Tajawal'";
        document.getElementById('fontSize').value = settings.size || 60;
        document.getElementById('sizeLabel').innerText = settings.size || 60;
    }
}

function saveSettings() {
    const settings = {
        colors: {}, font: document.getElementById('fontFamily').value, size: document.getElementById('fontSize').value
    };
    colorFields.forEach(id => settings.colors[id] = document.getElementById(id).value);
    localStorage.setItem('userSettings', JSON.stringify(settings));
    alert("تم حفظ الألوان والإعدادات بنجاح! ✨");
}

// الوظيفة الأساسية: تلوين النص
function colorize() {
    const text = mainInput.value;
    const colors = {};
    colorFields.forEach(id => colors[id] = document.getElementById(id).value);

    const AR = { F:'\u064E', D:'\u064F', K:'\u0650', SU:'\u0652', TF:'\u064B', TD:'\u064C', TK:'\u064D', SH:'\u0651' };
    let html = "";
    const chars = Array.from(text);

    for (let i = 0; i < chars.length; i++) {
        let ch = chars[i], n1 = chars[i+1], n2 = chars[i+2];
        if (Object.values(AR).includes(ch)) continue;

        if (n1 === AR.SH) {
            let combo = n1;
            let shColor = (n2 === AR.D) ? colors.sh_damma : (n2 === AR.K) ? colors.sh_kasra : colors.sh_fatha;
            if (Object.values(AR).includes(n2)) { combo += n2; i++; }
            html += `<span style="color:${shColor}">${ch}${combo}</span>`;
            i++;
        } 
        else if (n1 && Object.values(AR).includes(n1)) {
            let markColor = (n1===AR.F)?colors.fatha : (n1===AR.D)?colors.damma : (n1===AR.K)?colors.kasra : (n1===AR.SU)?colors.sukun : (n1===AR.TF)?colors.t_fatha : (n1===AR.TD)?colors.t_damma : colors.t_kasra;
            html += `<span style="color:${markColor}">${ch}${n1}</span>`;
            i++;
        } 
        else if (['ا', 'و', 'ي', 'ى'].includes(ch) && (!n1 || !Object.values(AR).includes(n1))) {
            html += `<span style="color:${colors.mad}">${ch}</span>`;
        }
        else {
            html += `<span style="color:${colors.baseText}">${ch}</span>`;
        }
    }
    displayArea.innerHTML = html;
    displayArea.style.fontFamily = document.getElementById('fontFamily').value;
    displayArea.style.fontSize = document.getElementById('fontSize').value + 'px';
}

// الاستماع الصوتي مع التظليل الأصفر الخفيف
function speakText() {
    const btn = document.getElementById('speakBtn');
    window.speechSynthesis.cancel();
    
    if (btn.innerText === "إيقاف 🛑") {
        btn.innerText = "استماع 🔊";
        colorize(); // إعادة الألوان الأصلية
        return;
    }

    const textToSpeak = displayArea.innerText;
    if(!textToSpeak.trim()) return;

    originalHTMLState = displayArea.innerHTML; // حفظ حالة التلوين الحالية
    
    const utter = new SpeechSynthesisUtterance(textToSpeak);
    utter.lang = 'ar-SA';
    utter.rate = parseFloat(document.getElementById('readSpeed').value);

    utter.onstart = () => { btn.innerText = "إيقاف 🛑"; };

    utter.onboundary = (event) => {
        if (event.name === 'word') {
            const before = textToSpeak.substring(0, event.charIndex);
            const word = textToSpeak.substring(event.charIndex, event.charIndex + event.charLength);
            const after = textToSpeak.substring(event.charIndex + event.charLength);
            
            displayArea.innerHTML = `<span>${before}</span><span style="background-color: #fff176; border-radius: 4px;">${word}</span><span>${after}</span>`;
        }
    };

    utter.onend = () => {
        btn.innerText = "استماع 🔊";
        displayArea.innerHTML = originalHTMLState; // العودة للألوان الأصلية
    };

    window.speechSynthesis.speak(utter);
}

// الوظائف الأخرى (مسح، صورة، نسخ، أرشيف)
function clearContent() {
    if(confirm("هل أنت متأكد من مسح النص؟")) {
        mainInput.value = "";
        displayArea.innerHTML = "";
        colorize();
    }
}

function downloadImage() {
    const area = document.getElementById('displayArea');
    html2canvas(area).then(canvas => {
        const link = document.createElement('a');
        link.download = 'colored-text-pro.png';
        link.href = canvas.toDataURL();
        link.click();
    });
}

function adjustFontSize(amount) {
    const slider = document.getElementById('fontSize');
    let newSize = parseInt(slider.value) + amount;
    if (newSize >= 20 && newSize <= 150) {
        slider.value = newSize;
        document.getElementById('sizeLabel').innerText = newSize;
        colorize();
    }
}

function copyToWord() {
    const range = document.createRange();
    range.selectNode(displayArea);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    document.execCommand("copy");
    alert("تم النسخ! 📋");
}

function saveToArchive() {
    let saved = JSON.parse(localStorage.getItem('myArchive') || '[]');
    saved.push({ 
        id: Date.now(), 
        text: displayArea.innerText, 
        html: displayArea.innerHTML,
        audio: audioUrl 
    });
    localStorage.setItem('myArchive', JSON.stringify(saved));
    audioUrl = null; 
    renderArchive();
    alert("تم الحفظ في الأرشيف بنجاح! ✅");
}

function renderArchive() {
    const container = document.getElementById('archiveContainer');
    let saved = JSON.parse(localStorage.getItem('myArchive') || '[]');
    container.innerHTML = saved.map(item => `
        <div class="archive-card">
            <p style="font-size:0.85rem; margin-bottom:10px;">${item.text.substring(0,35)}...</p>
            ${item.audio ? `<audio controls src="${item.audio}" style="width:100%; margin-bottom:10px; height:30px;"></audio>` : '<p style="font-size:0.7rem; color:gray;">لا يوجد تسجيل</p>'}
            <div style="display:flex; gap:5px;">
                <button class="btn btn-blue" style="padding:5px 10px; font-size:0.7rem;" onclick="restore('${item.id}')">فتح</button>
                <button class="btn btn-red" style="padding:5px 10px; font-size:0.7rem;" onclick="deleteItem('${item.id}')">حذف</button>
            </div>
        </div>
    `).reverse().join('');
}

window.deleteItem = (id) => {
    let saved = JSON.parse(localStorage.getItem('myArchive')).filter(i => i.id != id);
    localStorage.setItem('myArchive', JSON.stringify(saved));
    renderArchive();
};

window.restore = (id) => {
    let item = JSON.parse(localStorage.getItem('myArchive')).find(i => i.id == id);
    if(item) {
        displayArea.innerHTML = item.html;
        mainInput.value = item.text;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

// التسجيل الصوتي
let mediaRecorder;
let audioChunks = [];
let audioUrl = null;

async function toggleRecording() {
    const btn = document.getElementById('recordBtn');
    const status = document.getElementById('recordingStatus');

    if (!mediaRecorder || mediaRecorder.state === "inactive") {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            mediaRecorder.ondataavailable = (event) => audioChunks.push(event.data);
            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
                const reader = new FileReader();
                reader.readAsDataURL(audioBlob);
                reader.onloadend = () => {
                    audioUrl = reader.result; 
                    alert("تم تجهيز التسجيل! اضغط على 'حفظ 💾' لتخزينه.");
                };
            };
            mediaRecorder.start();
            btn.innerText = "⏹️ إيقاف";
            status.style.display = "block";
        } catch(e) { alert("يرجى السماح بالوصول للميكروفون."); }
    } else {
        mediaRecorder.stop();
        btn.innerText = "🎙️ تسجيل";
        status.style.display = "none";
    }
}

// تحسين الأداء
let timer;
mainInput.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(colorize, 300);
};

document.getElementById('fontSize').oninput = function() { 
    document.getElementById('sizeLabel').innerText = this.value; 
    colorize(); 
};

document.getElementById('readSpeed').oninput = function() { 
    document.getElementById('speedLabel').innerText = this.value; 
};

document.querySelectorAll('input[type="color"], select').forEach(el => el.onchange = colorize);
document.getElementById('nightModeBtn').onclick = () => document.body.classList.toggle('dark');

window.onload = () => { loadSettings(); renderArchive(); colorize(); };