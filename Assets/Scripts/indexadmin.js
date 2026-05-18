  
        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
        import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
   import { firebaseConfig } from "../../Banco_Dados/FirebaseConfig.js";



        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);

        // --- Relógio em Tempo Real ---
        function atualizarRelogio() {
            const agora = new Date();
            const horas = agora.getHours().toString().padStart(2, '0');
            const minutos = agora.getMinutes().toString().padStart(2, '0');
            const segundos = agora.getSeconds().toString().padStart(2, '0');
            document.getElementById('relogioText').textContent = `${horas}:${minutos}:${segundos}`;
        }
        setInterval(atualizarRelogio, 1000);
        atualizarRelogio();

        // Data Dinâmica no Footer
        document.getElementById('year').innerText = new Date().getFullYear();

        // --- Lógica do Modal de Autenticação ---
        const authModal = document.getElementById('authModal');
        const authModalContent = document.getElementById('authModalContent');
        const userDisplay = document.getElementById('userDisplay');
        const btnLoginTop = document.getElementById('btnLoginTop');
        const btnLogoutTop = document.getElementById('btnLogoutTop');
        const authMessage = document.getElementById('authMessage');

        const toggleModal = (show) => {
            if(show) {
                authModal.classList.remove('hidden');
                authModal.classList.add('flex');
                setTimeout(() => {
                    authModal.classList.remove('opacity-0');
                    authModalContent.classList.remove('opacity-0', 'scale-95', 'translate-y-4');
                }, 10);
            } else {
                authModal.classList.add('opacity-0');
                authModalContent.classList.add('opacity-0', 'scale-95', 'translate-y-4');
                setTimeout(() => { 
                    authModal.classList.add('hidden'); 
                    authModal.classList.remove('flex');
                    document.getElementById('authForm').reset();
                    authMessage.classList.add('hidden');
                }, 300);
            }
        };

        btnLoginTop.addEventListener('click', () => toggleModal(true));
        document.getElementById('closeModalBtn').addEventListener('click', () => toggleModal(false));
        authModal.addEventListener('click', (e) => { if(e.target === authModal) toggleModal(false); });

        // Observador de Autenticação
        onAuthStateChanged(auth, (user) => {
            if (user) {
                userDisplay.textContent = user.email.split('@')[0].toLowerCase();
                btnLoginTop.classList.add('hidden');
                btnLogoutTop.classList.remove('hidden');
                toggleModal(false);
            } else {
                userDisplay.textContent = 'Visitante';
                btnLoginTop.classList.remove('hidden');
                btnLogoutTop.classList.add('hidden');
            }
        });

        // Evento de Login
        document.getElementById('authForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnSubmitLogin');
            btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Validando...';
            btn.classList.add('opacity-80', 'cursor-not-allowed');
            try {
                await signInWithEmailAndPassword(auth, document.getElementById('emailInput').value, document.getElementById('passwordInput').value);
            } catch (error) {
                authMessage.classList.remove('hidden', 'bg-green-500/20', 'text-green-400', 'border-green-500/30');
                authMessage.textContent = "Acesso negado. Verifique os dados.";
                authMessage.classList.add('bg-red-500/20', 'text-red-400', 'border-red-500/30');
            } finally {
                btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Validar Acesso';
                btn.classList.remove('opacity-80', 'cursor-not-allowed');
            }
        });

        // Evento de Recuperar Senha
        document.getElementById('btnRecuperar').addEventListener('click', async () => {
            const email = document.getElementById('emailInput').value;
            const btnR = document.getElementById('btnRecuperar');
            
            if(!email) { 
                authMessage.classList.remove('hidden');
                authMessage.textContent = "Insira o e-mail no campo acima primeiro.";
                authMessage.classList.add('bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
                return; 
            }
            
            btnR.innerHTML = '<i class="fas fa-spinner fa-spin"></i>...';
            try {
                await sendPasswordResetEmail(auth, email);
                authMessage.classList.remove('hidden', 'bg-red-500/20', 'text-red-400', 'border-red-500/30', 'bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
                authMessage.textContent = "Link de recuperação enviado!";
                authMessage.classList.add('bg-green-500/20', 'text-green-400', 'border-green-500/30');
            } catch (e) { 
                authMessage.classList.remove('hidden');
                authMessage.textContent = "Erro ao enviar. E-mail não encontrado.";
                authMessage.classList.add('bg-red-500/20', 'text-red-400', 'border-red-500/30');
            } finally {
                btnR.innerHTML = 'Esqueceu a senha?';
            }
        });

        // Evento Sair
        btnLogoutTop.addEventListener('click', () => signOut(auth));
   