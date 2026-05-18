import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
// IMPORTANTE: 'doc' e 'setDoc' foram adicionados na importação abaixo
import { getFirestore, collection, query, where, onSnapshot, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { firebaseConfig } from "../../Banco_Dados/FirebaseConfig.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// UI de Data
document.getElementById('year').innerText = new Date().getFullYear();
document.getElementById('current-date').innerText = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

// Firestore - Carrossel de Reservas
const track = document.getElementById('carouselTrack');
const getHojeStr = () => { const h = new Date(); return new Date(h.getTime() - (h.getTimezoneOffset() * 60000)).toISOString().split('T')[0]; }
const hojeStr = getHojeStr();
let objAmanha = new Date(); objAmanha.setDate(objAmanha.getDate() + 1);
const amanhaStr = new Date(objAmanha.getTime() - (objAmanha.getTimezoneOffset() * 60000)).toISOString().split('T')[0];

const q = query(collection(db, "reservas"), where("data", "in", [hojeStr, amanhaStr]));
onSnapshot(q, (snapshot) => {
    track.innerHTML = ''; 
    if(snapshot.empty) {
        track.innerHTML = '<div class="text-slate-500 font-medium text-sm py-12 w-full text-center bg-slate-800/30 rounded-2xl border border-slate-700/30 border-dashed">Nenhuma reserva agendada para hoje ou amanhã. <i class="fas fa-mug-hot ml-2"></i></div>';
        return;
    }
    let reservas = [];
    snapshot.forEach(doc => reservas.push({ id: doc.id, ...doc.data() }));
    reservas.sort((a, b) => a.data !== b.data ? a.data.localeCompare(b.data) : a.hora.localeCompare(b.hora));

    reservas.forEach(r => {
        const isHoje = r.data === hojeStr;
        const diaText = isHoje ? 'Hoje' : 'Amanhã';
        const badgeColor = isHoje ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'bg-purple-500/20 text-purple-400 border-purple-500/30';
        const profNomeCurto = r.profNome ? r.profNome.split(' ')[0] : 'Prof';
        
        track.insertAdjacentHTML('beforeend', `
            <div class="snap-start flex-none w-[280px] bg-slate-800/60 backdrop-blur-sm border border-slate-700 rounded-2xl p-5 shadow-lg hover:border-blue-500/50 hover:bg-slate-800 transition-all hover:-translate-y-1 group">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-[10px] font-bold px-3 py-1.5 rounded-lg border uppercase tracking-wider ${badgeColor}">${diaText}</span>
                    <span class="text-xs font-bold text-slate-300 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-700"><i class="far fa-clock mr-1 text-slate-500"></i> ${r.hora ? r.hora.split(' (')[0] : 'Aula'}</span>
                </div>
                <h4 class="font-bold text-white text-lg mb-4 flex items-center gap-2"><i class="fas fa-laptop-code text-slate-500 group-hover:text-blue-400"></i> ${r.recurso}</h4>
                <div class="flex items-center gap-3 mt-auto pt-4 border-t border-slate-700/50">
                    <div class="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-md border border-white/10" style="background-color: ${r.profCor || '#3b82f6'}">${profNomeCurto.charAt(0).toUpperCase()}</div>
                    <div class="flex flex-col">
                        <span class="text-sm font-bold text-slate-200">${profNomeCurto}</span>
                        <span class="text-[11px] text-slate-400 uppercase tracking-wide">Turma: <span class="text-slate-300">${r.turma}</span></span>
                    </div>
                </div>
            </div>
        `);
    });
});

document.getElementById('btnNext').addEventListener('click', () => track.scrollBy({ left: 310, behavior: 'smooth' }));
document.getElementById('btnPrev').addEventListener('click', () => track.scrollBy({ left: -310, behavior: 'smooth' }));

// ----------------------------------------------------
// Lógica de Autenticação (Login & Cadastro)
// ----------------------------------------------------
const authModal = document.getElementById('authModal');
const authModalContent = document.getElementById('authModalContent');
const userDisplay = document.getElementById('userDisplay');
const btnLoginTop = document.getElementById('btnLoginTop');
const btnLogoutTop = document.getElementById('btnLogoutTop');
const authMessage = document.getElementById('authMessage');
const authForm = document.getElementById('authForm');

let isLoginMode = true;

const toggleModal = (show) => {
    if(show) {
        authModal.classList.remove('hidden'); authModal.classList.add('flex');
        setTimeout(() => { authModal.classList.remove('opacity-0'); authModalContent.classList.remove('opacity-0', 'scale-95', 'translate-y-4'); }, 10);
    } else {
        authModal.classList.add('opacity-0'); authModalContent.classList.add('opacity-0', 'scale-95', 'translate-y-4');
        setTimeout(() => { authModal.classList.add('hidden'); authModal.classList.remove('flex'); authForm.reset(); authMessage.classList.add('hidden'); }, 300);
    }
};

btnLoginTop.addEventListener('click', () => toggleModal(true));
document.getElementById('closeModalBtn').addEventListener('click', () => toggleModal(false));
authModal.addEventListener('click', (e) => { if(e.target === authModal) toggleModal(false); });

// Lógica das Abas
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const nameFieldContainer = document.getElementById('nameFieldContainer');
const btnSubmitAuth = document.getElementById('btnSubmitAuth');
const btnRecuperar = document.getElementById('btnRecuperar');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');
const nameInput = document.getElementById('nameInput');

const setTabMode = (loginMode) => {
    isLoginMode = loginMode;
    authMessage.classList.add('hidden');
    if (loginMode) {
        tabLogin.className = "flex-1 py-2.5 text-sm font-bold rounded-lg bg-blue-600 text-white shadow transition-all";
        tabRegister.className = "flex-1 py-2.5 text-sm font-bold rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all";
        nameFieldContainer.classList.remove('height-auto-visible');
        nameFieldContainer.classList.add('height-0-hidden');
        btnRecuperar.classList.remove('hidden');
        modalTitle.textContent = "Acesso Restrito";
        modalSubtitle.textContent = "Faça login para gerenciar o portal";
        btnSubmitAuth.innerHTML = '<i class="fas fa-sign-in-alt"></i> Entrar no Sistema';
        nameInput.removeAttribute('required');
    } else {
        tabRegister.className = "flex-1 py-2.5 text-sm font-bold rounded-lg bg-indigo-600 text-white shadow transition-all";
        tabLogin.className = "flex-1 py-2.5 text-sm font-bold rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all";
        nameFieldContainer.classList.remove('height-0-hidden');
        nameFieldContainer.classList.add('height-auto-visible');
        btnRecuperar.classList.add('hidden');
        modalTitle.textContent = "Criar Conta";
        modalSubtitle.textContent = "Registre-se para acessar os módulos";
        btnSubmitAuth.innerHTML = '<i class="fas fa-user-plus"></i> Finalizar Cadastro';
        nameInput.setAttribute('required', 'true');
    }
};

tabLogin.addEventListener('click', () => setTabMode(true));
tabRegister.addEventListener('click', () => setTabMode(false));

// Envio do Formulário (Login ou Cadastro)
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('emailInput').value;
    const password = document.getElementById('passwordInput').value;
    const name = nameInput.value;

    btnSubmitAuth.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Processando...';
    btnSubmitAuth.classList.add('opacity-80', 'cursor-not-allowed');
    
    try {
        if (isLoginMode) {
            await signInWithEmailAndPassword(auth, email, password);
        } else {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Atualiza o perfil de autenticação padrão
            await updateProfile(user, { displayName: name });
            
            // NOVO CÓDIGO: Salva as informações e a role no Firestore
            await setDoc(doc(db, "usuarios", user.uid), {
                uid: user.uid,
                nome: name,
                email: email,
                role: "user", // Define a permissão padrão
                criadoEm: new Date().toISOString()
            });
        }
    } catch (error) {
        let errorMsg = "Erro desconhecido.";
        if(error.code === 'auth/email-already-in-use') errorMsg = "E-mail já está em uso.";
        else if(error.code === 'auth/weak-password') errorMsg = "A senha deve ter pelo menos 6 caracteres.";
        else if(error.code === 'auth/invalid-credential') errorMsg = "E-mail ou senha incorretos.";
        
        authMessage.classList.remove('hidden', 'bg-green-500/20', 'text-green-400', 'border-green-500/30');
        authMessage.textContent = errorMsg;
        authMessage.classList.add('bg-red-500/20', 'text-red-400', 'border-red-500/30');
    } finally {
        btnSubmitAuth.innerHTML = isLoginMode ? '<i class="fas fa-sign-in-alt"></i> Entrar no Sistema' : '<i class="fas fa-user-plus"></i> Finalizar Cadastro';
        btnSubmitAuth.classList.remove('opacity-80', 'cursor-not-allowed');
    }
});

// Recuperar Senha
btnRecuperar.addEventListener('click', async () => {
    const email = document.getElementById('emailInput').value;
    if(!email) { 
        authMessage.classList.remove('hidden', 'bg-red-500/20', 'text-red-400', 'border-red-500/30', 'bg-green-500/20', 'text-green-400', 'border-green-500/30');
        authMessage.textContent = "Insira seu e-mail no campo acima.";
        authMessage.classList.add('bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
        return; 
    }
    
    btnRecuperar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Aguarde...';
    try {
        await sendPasswordResetEmail(auth, email);
        authMessage.classList.remove('hidden', 'bg-red-500/20', 'text-red-400', 'border-red-500/30', 'bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
        authMessage.textContent = "Link de recuperação enviado!";
        authMessage.classList.add('bg-green-500/20', 'text-green-400', 'border-green-500/30');
    } catch (e) { 
        authMessage.classList.remove('hidden', 'bg-green-500/20', 'text-green-400', 'border-green-500/30', 'bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
        authMessage.textContent = "Erro ao enviar e-mail. Verifique se ele está correto.";
        authMessage.classList.add('bg-red-500/20', 'text-red-400', 'border-red-500/30');
    } finally {
        btnRecuperar.innerHTML = 'Esqueceu a senha?';
    }
});

// Observador de Estado
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Prioriza o displayName que salvamos no cadastro
        const display = user.displayName || user.email.split('@')[0];
        userDisplay.textContent = `Olá, ${display}`;
        btnLoginTop.classList.add('hidden');
        btnLogoutTop.classList.remove('hidden');
        toggleModal(false);
    } else {
        userDisplay.textContent = 'Visitante';
        btnLoginTop.classList.remove('hidden');
        btnLogoutTop.classList.add('hidden');
        setTabMode(true); // Reseta pra login ao sair
    }
});

btnLogoutTop.addEventListener('click', () => signOut(auth));