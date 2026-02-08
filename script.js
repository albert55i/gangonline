// Configuración del canvas
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const PIXEL_SIZE = 10;
const GRID_WIDTH = canvas.width / PIXEL_SIZE;
const GRID_HEIGHT = canvas.height / PIXEL_SIZE;

// Estado de la aplicación
let grid = [];
let gangas = [];
let currentUser = {
    name: 'Invitado',
    ganga: null,
    clicksLeft: 10
};

// Gangas predefinidas (estilo pandillas de barrio)
const defaultGangas = [
    { name: 'Los Bloods', color: '#CC0000', tag: 'BLD', members: 0, territory: 0 },
    { name: 'Los Crips', color: '#0033CC', tag: 'CRP', members: 0, territory: 0 },
    { name: 'Los Latin Kings', color: '#FFD700', tag: 'LK', members: 0, territory: 0 },
    { name: 'MS-13', color: '#000080', tag: 'MS13', members: 0, territory: 0 },
    { name: 'La Tribu', color: '#00CC00', tag: 'TRB', members: 0, territory: 0 },
    { name: 'Los Ñetas', color: '#FF6600', tag: 'ÑTS', members: 0, territory: 0 },
    { name: 'Barrio 18', color: '#800080', tag: 'B18', members: 0, territory: 0 },
    { name: 'Los Vatos Locos', color: '#CC0066', tag: 'VL', members: 0, territory: 0 }
];

// Inicializar la aplicación
function init() {
    // Cargar gangas del localStorage o usar las predefinidas
    const savedGangas = localStorage.getItem('gangas');
    if (savedGangas) {
        gangas = JSON.parse(savedGangas);
    } else {
        gangas = [...defaultGangas];
        saveGangas();
    }

    // Cargar grid del localStorage
    const savedGrid = localStorage.getItem('grid');
    if (savedGrid) {
        grid = JSON.parse(savedGrid);
    } else {
        initGrid();
    }

    // Cargar usuario
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
    }

    updateUI();
    renderCanvas();
    setupEventListeners();
    startClickRegen();
}

// Inicializar grid vacío
function initGrid() {
    grid = [];
    for (let y = 0; y < GRID_HEIGHT; y++) {
        grid[y] = [];
        for (let x = 0; x < GRID_WIDTH; x++) {
            grid[y][x] = '#1a1a1a';
        }
    }
    saveGrid();
}

// Renderizar canvas
function renderCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            ctx.fillStyle = grid[y][x];
            ctx.fillRect(x * PIXEL_SIZE, y * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
        }
    }

    // Dibujar grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= GRID_WIDTH; x++) {
        ctx.beginPath();
        ctx.moveTo(x * PIXEL_SIZE, 0);
        ctx.lineTo(x * PIXEL_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= GRID_HEIGHT; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * PIXEL_SIZE);
        ctx.lineTo(canvas.width, y * PIXEL_SIZE);
        ctx.stroke();
    }
}

// Event listeners
function setupEventListeners() {
    // Click en canvas
    canvas.addEventListener('click', handleCanvasClick);
    
    // Movimiento del mouse
    canvas.addEventListener('mousemove', handleMouseMove);
    
    // Modal
    document.getElementById('btnOpenModal').addEventListener('click', openModal);
    document.querySelector('.close').addEventListener('click', closeModal);
    
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    // Formulario crear ganga
    document.getElementById('createGangaForm').addEventListener('submit', handleCreateGanga);
    
    // Color picker
    document.getElementById('gangaColor').addEventListener('input', (e) => {
        document.getElementById('colorPreview').style.background = e.target.value;
    });
    
    // Input username
    document.getElementById('usernameInput').addEventListener('input', (e) => {
        currentUser.name = e.target.value || 'Invitado';
        saveUser();
        updateUI();
    });
    
    // Click fuera del modal
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('modal');
        if (e.target === modal) {
            closeModal();
        }
    });
}

// Manejar click en canvas
function handleCanvasClick(e) {
    if (!currentUser.ganga) {
        alert('¡Primero únete o crea una ganga!');
        openModal();
        return;
    }

    if (currentUser.clicksLeft <= 0) {
        alert('¡No te quedan clicks! Espera a que se regeneren.');
        return;
    }

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / (rect.width / GRID_WIDTH));
    const y = Math.floor((e.clientY - rect.top) / (rect.height / GRID_HEIGHT));

    if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
        const ganga = gangas.find(g => g.name === currentUser.ganga);
        if (ganga) {
            grid[y][x] = ganga.color;
            currentUser.clicksLeft--;
            saveGrid();
            saveUser();
            renderCanvas();
            updateTerritory();
            updateUI();
        }
    }
}

// Manejar movimiento del mouse
function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / (rect.width / GRID_WIDTH));
    const y = Math.floor((e.clientY - rect.top) / (rect.height / GRID_HEIGHT));
    document.getElementById('position').textContent = `X: ${x}, Y: ${y}`;
}

// Abrir modal
function openModal() {
    document.getElementById('modal').classList.add('active');
    renderAvailableGangas();
}

// Cerrar modal
function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

// Cambiar tab
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');
}

// Renderizar gangas disponibles
function renderAvailableGangas() {
    const container = document.getElementById('availableGangas');
    container.innerHTML = '';
    
    gangas.forEach(ganga => {
        const div = document.createElement('div');
        div.className = 'ganga-option';
        div.style.borderColor = ganga.color;
        div.innerHTML = `
            <h4>${ganga.name}</h4>
            <span class="tag">${ganga.tag}</span>
            <p>${ganga.members} miembros</p>
        `;
        div.addEventListener('click', () => joinGanga(ganga.name));
        container.appendChild(div);
    });
}

// Unirse a ganga
function joinGanga(gangaName) {
    const ganga = gangas.find(g => g.name === gangaName);
    if (ganga) {
        // Quitar de la ganga anterior
        if (currentUser.ganga) {
            const oldGanga = gangas.find(g => g.name === currentUser.ganga);
            if (oldGanga) oldGanga.members--;
        }
        
        currentUser.ganga = gangaName;
        ganga.members++;
        saveGangas();
        saveUser();
        updateUI();
        closeModal();
        alert(`¡Te has unido a ${gangaName}! 🎨`);
    }
}

// Crear nueva ganga
function handleCreateGanga(e) {
    e.preventDefault();
    
    const name = document.getElementById('gangaName').value;
    const color = document.getElementById('gangaColor').value;
    const tag = document.getElementById('gangaTag').value.toUpperCase();
    
    // Validaciones
    if (gangas.find(g => g.name === name)) {
        alert('Ya existe una ganga con ese nombre');
        return;
    }
    
    if (gangas.find(g => g.tag === tag)) {
        alert('Ya existe una ganga con ese tag');
        return;
    }
    
    // Crear ganga
    const newGanga = {
        name,
        color,
        tag,
        members: 1,
        territory: 0
    };
    
    gangas.push(newGanga);
    currentUser.ganga = name;
    
    saveGangas();
    saveUser();
    updateUI();
    closeModal();
    
    // Limpiar formulario
    document.getElementById('createGangaForm').reset();
    document.getElementById('colorPreview').style.background = '#FF0000';
    
    alert(`¡Ganga "${name}" creada! 🎨`);
}

// Actualizar territorio
function updateTerritory() {
    gangas.forEach(ganga => {
        ganga.territory = 0;
    });
    
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            const color = grid[y][x];
            const ganga = gangas.find(g => g.color === color);
            if (ganga) {
                ganga.territory++;
            }
        }
    }
    
    saveGangas();
}

// Actualizar UI
function updateUI() {
    // Usuario
    document.getElementById('username').textContent = currentUser.name;
    document.getElementById('userGanga').textContent = currentUser.ganga || 'Sin ganga';
    document.getElementById('clicksLeft').textContent = currentUser.clicksLeft;
    document.getElementById('usernameInput').value = currentUser.name === 'Invitado' ? '' : currentUser.name;
    
    // Color de la ganga del usuario
    if (currentUser.ganga) {
        const ganga = gangas.find(g => g.name === currentUser.ganga);
        if (ganga) {
            document.getElementById('userGanga').style.background = ganga.color;
        }
    }
    
    // Lista de gangas
    const gangasList = document.getElementById('gangasList');
    gangasList.innerHTML = '';
    gangas.forEach(ganga => {
        const div = document.createElement('div');
        div.className = 'ganga-card';
        div.style.borderColor = ganga.color;
        div.innerHTML = `
            <h3>${ganga.name}</h3>
            <span class="tag">${ganga.tag}</span>
            <p class="members">👥 ${ganga.members} miembros</p>
            <p class="territory" style="color: ${ganga.color}">🎨 ${ganga.territory} píxeles</p>
        `;
        gangasList.appendChild(div);
    });
    
    // Leaderboard
    const leaderboard = [...gangas].sort((a, b) => b.territory - a.territory);
    const leaderboardList = document.getElementById('leaderboardList');
    leaderboardList.innerHTML = '';
    leaderboard.slice(0, 10).forEach(ganga => {
        const li = document.createElement('li');
        li.style.borderColor = ganga.color;
        li.innerHTML = `
            <span><strong>${ganga.name}</strong> (${ganga.tag})</span>
            <span>${ganga.territory} píxeles | ${ganga.members} miembros</span>
        `;
        leaderboardList.appendChild(li);
    });
}

// Regenerar clicks
function startClickRegen() {
    setInterval(() => {
        if (currentUser.clicksLeft < 10) {
            currentUser.clicksLeft++;
            saveUser();
            updateUI();
        }
    }, 30000); // 30 segundos
}

// Guardar en localStorage
function saveGrid() {
    localStorage.setItem('grid', JSON.stringify(grid));
}

function saveGangas() {
    localStorage.setItem('gangas', JSON.stringify(gangas));
}

function saveUser() {
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
}

// Iniciar aplicación
init();
