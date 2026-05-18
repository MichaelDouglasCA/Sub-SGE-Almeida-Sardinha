
    // 1. CONFIGURAÇÃO FIREBASE E AUTENTICAÇÃO
    const firebaseConfig = {
        apiKey: "AIzaSyDsZ19-3h_2vgkGXs0qxPYkslwd93sq-S0",
        authDomain: "pibid-d8d73.firebaseapp.com",
        projectId: "pibid-d8d73",
        storageBucket: "pibid-d8d73.firebasestorage.app",
        messagingSenderId: "1061664782089",
        appId: "1:1061664782089:web:af3ecfd0004315cb2245d8"
    };
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.firestore();
    let currentUserId = null;

    auth.onAuthStateChanged(user => {
        if (user) {
            document.getElementById('loginScreen').style.display = 'none';
            document.getElementById('appScreen').style.display = 'flex';
            document.getElementById('userDisplay').innerText = user.email;
            currentUserId = user.uid;
            iniciarSistema();
        } else {
            document.getElementById('loginScreen').style.display = 'flex';
            document.getElementById('appScreen').style.display = 'none';
            currentUserId = null;
        }
    });

    function realizarLogin() {
        const email = document.getElementById('emailLogin').value;
        const pass = document.getElementById('passLogin').value;
        if (!email || !pass) return;
        auth.signInWithEmailAndPassword(email, pass).catch(err => {
            if(err.code === 'auth/user-not-found') {
                auth.createUserWithEmailAndPassword(email, pass).catch(e => alert(e.message));
            } else { alert("Erro: " + err.message); }
        });
    }
    function fazerLogout() { auth.signOut(); }

    // 2. SALVAMENTO DE DADOS (FIRESTORE)
    const camposFixos = ['responsavel', 'funcao', 'entidade', 'aaee'];

    async function loadData() {
        if (!currentUserId) return;
        try {
            const doc = await db.collection("usuarios_atesto").doc(currentUserId).get();
            if (doc.exists) {
                camposFixos.forEach(id => { if (doc.data()[id]) document.getElementById(id).value = doc.data()[id]; });
            }
            updateStamp();
        } catch (e) {}
    }

    let saveTimeout;
    function debounceSave() {
        document.getElementById('saveIndicator').innerText = "Salvando...";
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(saveData, 1000);
    }
    async function saveData() {
        if (!currentUserId) return;
        const data = {}; camposFixos.forEach(id => { data[id] = document.getElementById(id).value; });
        await db.collection("usuarios_atesto").doc(currentUserId).set(data);
        document.getElementById('saveIndicator').innerText = "Salvo ✔️";
    }

    // 3. LÓGICA DO CARIMBO E DESENHO NO CANVAS
    function iniciarSistema() {
        document.getElementById('dataAtesto').value = new Date().toLocaleDateString('pt-BR');
        loadData(); toggleFields(); updateStamp();
    }

    const canvas = document.getElementById('stampCanvas');
    const ctx = canvas.getContext('2d');

    function toggleFields() {
        const mod = document.getElementById('modeloSelect').value;
        document.getElementById('fieldsLocomocao').classList.toggle('hidden', mod !== 'locomocao');
        document.getElementById('fieldsPDDE').classList.toggle('hidden', mod !== 'pdde');
        document.getElementById('fieldsFinanceiro').classList.toggle('hidden', mod !== 'financeiro');
        document.getElementById('fieldsPatrimonio').classList.toggle('hidden', mod !== 'patrimonio');
    }

    function updateStamp() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const modelo = document.getElementById('modeloSelect').value;
        
        const res = document.getElementById('responsavel').value || "NOME DO RESPONSÁVEL";
        const fun = document.getElementById('funcao').value || "FUNÇÃO / CARGO";
        const ent = document.getElementById('entidade').value || "UNIDADE EXECUTORA";
        const dt = document.getElementById('dataAtesto').value || "DD/MM/AAAA";

        ctx.strokeStyle = '#000'; ctx.lineWidth = 2; 
        ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
        ctx.fillStyle = '#000'; ctx.textAlign = 'center';

        const centroX = canvas.width / 2;

        if (modelo === 'locomocao') {
            const aaee = document.getElementById('aaee').value || "AAEE";
            const serv = document.getElementById('servidor').value || "NOME DO SERVIDOR";
            const port = document.getElementById('portaria').value || "XX/XX";

            ctx.font = '22px Arial'; ctx.fillText('Atesto que foram prestados os serviços', centroX, 50);
            ctx.fillText('especificados neste documento, de interesse da AAEE', centroX, 80);
            ctx.fillText(aaee + '.', centroX, 110);
            ctx.font = '20px Arial'; ctx.fillText('Destinados a locomoção do servidor', centroX, 150);
            ctx.font = 'bold 20px Arial'; ctx.fillText(serv.toUpperCase(), centroX, 180);
            ctx.font = '20px Arial'; ctx.fillText(', Conforme portaria n° ' + port, centroX, 210);
            ctx.fillText('Em, ' + dt, centroX, 240);
            ctx.font = 'bold 20px Arial'; ctx.fillText(res, centroX, 280);
            ctx.font = '18px Arial'; ctx.fillText(fun, centroX, 305);

        } else if (modelo === 'financeiro') {
            const pagto = document.getElementById('formaPagto').value || "_____________________________";
            ctx.font = 'bold 26px Arial'; ctx.fillText('CONFERIDO E PAGO', centroX, 60);
            ctx.beginPath(); ctx.moveTo(40, 80); ctx.lineTo(canvas.width - 40, 80); ctx.stroke();
            
            ctx.font = '18px Arial'; ctx.textAlign = 'left';
            ctx.fillText('Certifico que a despesa referente a este documento', 40, 120);
            ctx.fillText('foi devidamente liquidada e paga.', 40, 145);
            ctx.fillText('Unidade: ' + ent, 40, 190);
            ctx.fillText('Conta / Ordem / Cheque: ' + pagto, 40, 225);
            ctx.fillText('Data do Pagamento: ' + dt, 40, 260);
            ctx.fillText('Responsável: ' + res, 40, 295);

        } else if (modelo === 'patrimonio') {
            const tomb = document.getElementById('tombamento').value || "______________________";
            ctx.font = 'bold 24px Arial'; ctx.fillText('INCORPORADO AO PATRIMÔNIO', centroX, 55);
            ctx.beginPath(); ctx.moveTo(40, 75); ctx.lineTo(canvas.width - 40, 75); ctx.stroke();
            
            ctx.font = '18px Arial'; ctx.textAlign = 'left';
            ctx.fillText('Certifico que o(s) material(is) permanente(s) constante(s)', 40, 115);
            ctx.fillText('neste documento foi(ram) recebido(s) e incorporado(s) ao', 40, 140);
            ctx.fillText('patrimônio desta Unidade.', 40, 165);
            ctx.font = 'bold 18px Arial'; ctx.fillText('Tombamento(s) Nº: ' + tomb, 40, 215);
            ctx.font = '18px Arial'; ctx.fillText('Data: ' + dt, 40, 255);
            ctx.fillText('Responsável: ' + res + ' (' + fun + ')', 40, 285);

        } else if (modelo === 'pdde') {
            const prog = document.getElementById('programa').value || "____________________";
            ctx.font = 'bold 22px Arial'; ctx.fillText('P D D E  /  F N D E', centroX, 55);
            ctx.beginPath(); ctx.moveTo(40, 75); ctx.lineTo(canvas.width - 40, 75); ctx.stroke();
            
            ctx.font = '18px Arial'; ctx.textAlign = 'left';
            ctx.fillText('Programa / Recurso: ' + prog, 40, 110);
            ctx.fillText('Atesto para os devidos fins de prestação de contas que os', 40, 150);
            ctx.fillText('materiais/serviços foram recebidos/prestados.', 40, 175);
            ctx.fillText('UEx: ' + ent, 40, 220);
            ctx.fillText('Data: ' + dt, 40, 255);
            ctx.fillText('Responsável: ' + res + ' - ' + fun, 40, 290);

        } else if (modelo === 'simples') {
            ctx.font = 'bold 26px Arial'; ctx.fillText('A T E S T O', centroX, 80);
            ctx.font = '20px Arial'; ctx.fillText('Declaro que os serviços ou materiais constantes', centroX, 140);
            ctx.fillText('neste documento foram devidamente recebidos.', centroX, 170);
            ctx.fillText('Data: ' + dt, centroX, 230);
            ctx.font = 'bold 20px Arial'; ctx.fillText(res, centroX, 270);
            ctx.font = '18px Arial'; ctx.fillText(fun, centroX, 300);

        } else {
            ctx.font = 'bold 24px Arial'; ctx.fillText('ATESTO DE RECEBIMENTO', centroX, 55);
            ctx.beginPath(); ctx.moveTo(40, 75); ctx.lineTo(canvas.width - 40, 75); ctx.stroke();
            ctx.font = '18px Arial'; ctx.textAlign = 'left';
            ctx.fillText('Unidade Executora: ' + ent, 40, 120);
            ctx.fillText('Atesto que os materiais foram recebidos e/ou os serviços', 40, 160);
            ctx.fillText('foram prestados de forma satisfatória.', 40, 185);
            ctx.fillText('Data: ' + dt, 40, 240);
            ctx.fillText('Responsável: ' + res, 40, 275);
            ctx.fillText('Função: ' + fun, 40, 305);
        }

        const boxW = 260, boxH = 60;
        const boxX = (canvas.width - boxW) / 2; 
        const boxY = canvas.height - 85; 
        
        ctx.setLineDash([5, 5]); 
        ctx.strokeStyle = '#00427a'; ctx.lineWidth = 1.5;
        ctx.strokeRect(boxX, boxY, boxW, boxH); 
        ctx.setLineDash([]);
        
        ctx.textAlign = 'center'; ctx.font = 'bold 12px Arial'; ctx.fillStyle = '#00427a';
        ctx.fillText('Assinatura Eletrônica (Gov.br)', centroX, boxY + 35);

        document.getElementById('stampPreview').src = canvas.toDataURL('image/png');
    }

    // 4. LEITOR DE PDF E ZOOM
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    let pdfDocJS = null, pageNum = 1, pdfBytesOriginal = null;
    let currentZoom = 1.3;

    document.getElementById('pdfInput').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file || file.type !== 'application/pdf') return;
        const reader = new FileReader();
        reader.onload = function() {
            pdfBytesOriginal = new Uint8Array(reader.result);
            pdfjsLib.getDocument({data: pdfBytesOriginal}).promise.then(function(pdfDoc_) {
                pdfDocJS = pdfDoc_; pageNum = 1; renderPage(pageNum);
                document.getElementById('draggableStamp').classList.remove('hidden');
            });
        };
        reader.readAsArrayBuffer(file);
    });

    function renderPage(num) {
        pdfDocJS.getPage(num).then(function(page) {
            const viewport = page.getViewport({scale: currentZoom});
            const pdfCanvas = document.getElementById('pdfCanvas');
            pdfCanvas.height = viewport.height; pdfCanvas.width = viewport.width;
            
            const container = document.getElementById('pdfContainer');
            container.style.width = viewport.width + 'px';
            container.style.height = viewport.height + 'px';

            page.render({ canvasContext: pdfCanvas.getContext('2d'), viewport: viewport });
            document.getElementById('pageInfo').innerText = `Pág: ${pageNum} / ${pdfDocJS.numPages}`;
        });
    }

    function prevPage() { if (pageNum > 1) { pageNum--; renderPage(pageNum); } }
    function nextPage() { if (pageNum < pdfDocJS.numPages) { pageNum++; renderPage(pageNum); } }
    function zoomIn() { currentZoom += 0.2; renderPage(pageNum); }
    function zoomOut() { if (currentZoom > 0.5) { currentZoom -= 0.2; renderPage(pageNum); } }


    // ==========================================
    // 5. MOVER AO CLICAR + DRAG & DROP
    // ==========================================
    const dragStamp = document.getElementById('draggableStamp');
    const pdfContainer = document.getElementById('pdfContainer');
    let isDragging = false, startX, startY, startLeft, startTop;

    // Clicar na tela para mover o carimbo
    pdfContainer.addEventListener('click', function(e) {
        if (e.target.id === 'stampPreview' || e.target.id === 'draggableStamp') return;

        const containerRect = this.getBoundingClientRect();
        const clickX = e.clientX - containerRect.left;
        const clickY = e.clientY - containerRect.top;

        const newLeft = clickX - (dragStamp.offsetWidth / 2);
        const newTop = clickY - (dragStamp.offsetHeight / 2);

        dragStamp.style.left = newLeft + 'px';
        dragStamp.style.top = newTop + 'px';

        dragStamp.style.transform = 'scale(1.05)';
        setTimeout(() => dragStamp.style.transform = 'scale(1)', 150);
    });

    // Lógica tradicional de Arrastar (Drag & Drop)
    dragStamp.addEventListener('mousedown', function(e) {
        isDragging = true;
        startX = e.clientX; startY = e.clientY;
        startLeft = parseInt(dragStamp.style.left || 0, 10);
        startTop = parseInt(dragStamp.style.top || 0, 10);
        dragStamp.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        e.preventDefault();
        dragStamp.style.left = (startLeft + (e.clientX - startX)) + 'px';
        dragStamp.style.top = (startTop + (e.clientY - startY)) + 'px';
    });

    document.addEventListener('mouseup', function() { isDragging = false; dragStamp.style.cursor = 'grab'; });

    // 6. APLICAR CARIMBO NO PDF COM INSTRUÇÕES DE ERRO
   // 6. APLICAR CARIMBO NO PDF (CORREÇÃO DE LEITURA "NO PDF HEADER FOUND")
    async function aplicarEBaixarPDF() {
        // Busca o arquivo direto do campo de upload na hora do clique!
        const fileInput = document.getElementById('pdfInput');
        
        if (!fileInput.files || fileInput.files.length === 0) {
            return alert('Faça o upload do PDF primeiro.');
        }

        try {
            const btn = document.querySelector('.btn-action');
            const textoOriginal = btn.innerText;
            btn.innerText = "⏳ Processando...";

            // LÊ O ARQUIVO FRESQUINHO (Evita o erro "No PDF header found")
            const file = fileInput.files[0];
            const arrayBuffer = await file.arrayBuffer(); 
            
            // 1. Carrega o PDF original
            const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
            
            // 2. Extrai a imagem do canvas
            const pngDataUrl = canvas.toDataURL('image/png');
            const stampImage = await pdfDoc.embedPng(pngDataUrl);

            // 3. Pega a página atual
            const targetPage = pdfDoc.getPages()[pageNum - 1];
            const pdfPageSize = targetPage.getSize();

            // 4. Medidas com trava de segurança
            let stampVisualLeft = parseInt(dragStamp.style.left, 10) || 50;
            let stampVisualTop = parseInt(dragStamp.style.top, 10) || 50;
            let stampVisualWidth = dragStamp.offsetWidth || 380;
            let stampVisualHeight = dragStamp.offsetHeight || 200;

            const pdfCanvasWidth = document.getElementById('pdfCanvas').offsetWidth || 1;
            const pdfCanvasHeight = document.getElementById('pdfCanvas').offsetHeight || 1;

            // 5. Converte o tamanho da tela pro tamanho do PDF
            const scaleX = pdfPageSize.width / pdfCanvasWidth;
            const scaleY = pdfPageSize.height / pdfCanvasHeight;

            const finalStampWidth = stampVisualWidth * scaleX;
            const finalStampHeight = stampVisualHeight * scaleY;

            const pdfX = stampVisualLeft * scaleX;
            const pdfY = pdfPageSize.height - ((stampVisualTop * scaleY) + finalStampHeight);

            // 6. Carimba no PDF
            targetPage.drawImage(stampImage, { 
                x: pdfX, 
                y: pdfY, 
                width: finalStampWidth, 
                height: finalStampHeight 
            });

            // 7. Salva e inicia o download
            const pdfBytesModificado = await pdfDoc.save();
            const blob = new Blob([pdfBytesModificado], { type: 'application/pdf' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            
            // Cria um nome bonito pro arquivo baixado
            const nomeOriginal = file.name.replace('.pdf', '');
            link.download = `${nomeOriginal}_Atestado.pdf`;
            
            link.click();

            // Restaura o botão
            btn.innerText = textoOriginal;

        } catch (error) { 
            console.error("Erro interno:", error);
            document.querySelector('.btn-action').innerText = "✔️ Confirmar Posição e Baixar PDF Carimbado";

            if (error.message.includes('encrypted')) {
                alert("ERRO: PDF PROTEGIDO 🛑\n\nEste arquivo está bloqueado. \nSolução: Abra o PDF no computador, clique em Imprimir (Ctrl+P), escolha 'Salvar como PDF' e use esse novo arquivo aqui.");
            } else {
                alert("Ocorreu um erro ao carimbar: " + error.message);
            }
        }
    }
