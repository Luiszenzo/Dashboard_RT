// Add this code to your existing script.js file

document.addEventListener('DOMContentLoaded', () => {
  const socket = io();
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = document.getElementById('status-text');
  const statusIcon = document.getElementById('status-icon');
  const errorMessage = document.getElementById('error-message');
  const reconnectBtn = document.getElementById('reconnect-btn');
  
  // Disconnect elements
  const clientIdValue = document.getElementById('client-id-value');
  const disconnectTimestampValue = document.getElementById('disconnect-timestamp-value');
  const disconnectMessageValue = document.getElementById('disconnect-message-value');
  const disconnectHistoryList = document.getElementById('disconnect-history-list');
  
  // Motion elements
  const motionStatus = document.getElementById('motion-status');
  const matriculaValue = document.getElementById('matricula-value');
  const motionCount = document.getElementById('motion-count');
  const timestampValue = document.getElementById('timestamp-value');
  const alertValue = document.getElementById('alert-value');
  const motionHistoryList = document.getElementById('motion-history-list');
  
  // Student information elements
  const studentMatricula = document.getElementById('student-matricula');
  const studentName = document.getElementById('student-name');
  const systemVersion = document.getElementById('system-version');
  const systemDevice = document.getElementById('system-device');
  
  // Chart data
  const motionChartData = {
    labels: [],
    datasets: [{
      label: 'Motion Count',
      data: [],
      borderColor: '#2ecc71',
      backgroundColor: 'rgba(46, 204, 113, 0.2)',
      borderWidth: 2,
      tension: 0.4,
      pointBackgroundColor: '#2ecc71',
      pointBorderColor: '#fff',
      pointRadius: 5,
      pointHoverRadius: 7,
      fill: true
    }]
  };
  
  const disconnectChartData = {
    labels: [],
    datasets: [{
      label: 'Disconnection Events',
      data: [],
      borderColor: '#e74c3c',
      backgroundColor: 'rgba(231, 76, 60, 0.2)',
      borderWidth: 2,
      tension: 0.4,
      pointBackgroundColor: '#e74c3c',
      pointBorderColor: '#fff',
      pointRadius: 5,
      pointHoverRadius: 7,
      fill: true,
      stepped: true
    }]
  };
  
  // History arrays
  const MAX_HISTORY_ITEMS = 10;
  let motionHistory = [];
  let disconnectHistory = [];
  
  // Motion tracking
  let lastMotionData = null;
  let motionDetected = false;
  let currentMotionValue = 0;
  
  // Charts
  let motionChart;
  let disconnectChart;
  
  // Initialize motion chart
  function initMotionChart() {
    const ctx = document.getElementById('motionChart').getContext('2d');
    motionChart = new Chart(ctx, {
      type: 'line',
      data: motionChartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Motion Count'
            },
            ticks: {
              precision: 0
            }
          },
          x: {
            title: {
              display: true,
              text: 'Time'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: '/class/IDGS11/2022371087/data',
            font: {
              size: 14
            }
          },
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            titleFont: {
              size: 14
            },
            bodyFont: {
              size: 13
            }
          }
        },
        animation: {
          duration: 1000
        }
      }
    });
  }
  
  // Initialize disconnect chart
  function initDisconnectChart() {
    const ctx = document.getElementById('disconnectChart').getContext('2d');
    disconnectChart = new Chart(ctx, {
      type: 'line',
      data: disconnectChartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Disconnection Events'
            },
            ticks: {
              precision: 0,
              stepSize: 1
            }
          },
          x: {
            title: {
              display: true,
              text: 'Time'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: '/clients/disconnect',
            font: {
              size: 14
            }
          },
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            titleFont: {
              size: 14
            },
            bodyFont: {
              size: 13
            }
          }
        },
        animation: {
          duration: 1000
        }
      }
    });
  }
  
  // Update motion chart with new data
  function updateMotionData(data) {
    // Check if data has the expected structure
    if (!data || !data.sensores) {
      console.error('Invalid data format received:', data);
      return;
    }
    
    const sensorData = data.sensores;
    const systemData = data.sistema || {};
    const studentData = data.estudiante || {};
    
    // Update motion status
    if (sensorData.motion_detected) {
      motionStatus.textContent = 'Motion Detected!';
      motionStatus.className = 'motion-active';
    } else {
      motionStatus.textContent = 'No Motion';
      motionStatus.className = 'motion-inactive';
    }
    
    // Update other fields
    matriculaValue.textContent = studentData.matricula || '-';
    motionCount.textContent = sensorData.motion_count || '0';
    timestampValue.textContent = systemData.timestamp ? `${systemData.timestamp} ms` : '-';
    alertValue.textContent = sensorData.motion_detected ? 'Yes' : 'No';
    
    // Update student information
    studentMatricula.textContent = studentData.matricula || '-';
    studentName.textContent = studentData.nombre || '-';
    systemVersion.textContent = systemData.version || '-';
    systemDevice.textContent = systemData.device || '-';
    
    // Update chart with the new data
    updateMotionChart(sensorData);
    
    // Add to history
    addToHistory({
      motion_detected: sensorData.motion_detected,
      motion_count: sensorData.motion_count,
      timestamp: systemData.timestamp,
      matricula: studentData.matricula,
      alert: sensorData.motion_detected
    });
  }
  
  // Update motion chart with new data
  function updateMotionChart(sensorData) {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    // Add new data point
    motionChartData.labels.push(timeString);
    motionChartData.datasets[0].data.push(sensorData.motion_count || 0);
    
    // Update last motion data and detection status
    lastMotionData = sensorData;
    motionDetected = sensorData.motion_detected || false;
    currentMotionValue = sensorData.motion_count || 0;
    
    // Limit data points to keep chart readable
    const MAX_DATA_POINTS = 15; // Increased from 10 to show more data points
    if (motionChartData.labels.length > MAX_DATA_POINTS) {
      motionChartData.labels.shift();
      motionChartData.datasets[0].data.shift();
    }
    
    // Update chart with faster animation
    motionChart.options.animation.duration = 300; // Faster animation (300ms instead of 1000ms)
    motionChart.update('active'); // Use 'active' mode for more responsive updates
  }
  
  // Update disconnect chart with new data
  function updateDisconnectChart() {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    // Add new data point (1 for each disconnection)
    disconnectChartData.labels.push(timeString);
    
    // Get current count or start at 1
    const lastCount = disconnectChartData.datasets[0].data.length > 0 
      ? disconnectChartData.datasets[0].data[disconnectChartData.datasets[0].data.length - 1] 
      : 0;
    
    disconnectChartData.datasets[0].data.push(lastCount + 1);
    
    // Limit data points to keep chart readable
    const MAX_DATA_POINTS = 10;
    if (disconnectChartData.labels.length > MAX_DATA_POINTS) {
      disconnectChartData.labels.shift();
      disconnectChartData.datasets[0].data.shift();
    }
    
    // Update chart
    disconnectChart.update();
  }
  
  // Simulate real-time updates for motion data
  // Remove or comment out the startRealtimeUpdates function since we'll update directly from MQTT data
  /*
  function startRealtimeUpdates() {
    setInterval(() => {
      if (!lastMotionData) return; // No data yet
      
      const now = new Date();
      const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      
      // Simulate motion value changes
      if (motionDetected) {
        // When motion is detected, increase the value (max 5)
        currentMotionValue = Math.min(5, currentMotionValue + 0.5);
      } else {
        // When no motion, decrease the value (min 0)
        currentMotionValue = Math.max(0, currentMotionValue - 0.3);
      }
      
      // Add new data point with simulated value
      motionChartData.labels.push(timeString);
      motionChartData.datasets[0].data.push(Math.round(currentMotionValue));
      
      // Limit data points
      const MAX_DATA_POINTS = 10;
      if (motionChartData.labels.length > MAX_DATA_POINTS) {
        motionChartData.labels.shift();
        motionChartData.datasets[0].data.shift();
      }
      
      // Update chart
      motionChart.update();
      
      // Update motion count display
      motionCount.textContent = Math.round(currentMotionValue);
      
    }, 1000); // Update every second
  }
  */
  
  // Update UI based on MQTT connection status
  function updateStatus(status, error) {
    statusText.textContent = status;
    
    // Remove all status classes
    statusIndicator.classList.remove(
      'status-connected', 
      'status-disconnected', 
      'status-connecting', 
      'status-error',
      'status-unknown'
    );
    
    // Update icon and status class based on connection status
    statusIcon.className = ''; // Clear previous icon classes
    
    // Add appropriate class based on status
    switch(status) {
      case 'Connected':
        statusIndicator.classList.add('status-connected');
        statusIcon.className = 'fas fa-check-circle';
        errorMessage.textContent = '';
        break;
      case 'Disconnected':
        statusIndicator.classList.add('status-disconnected');
        statusIcon.className = 'fas fa-times-circle';
        break;
      case 'Connecting...':
        statusIndicator.classList.add('status-connecting');
        statusIcon.className = 'fas fa-spinner fa-spin';
        break;
      case 'Error':
        statusIndicator.classList.add('status-error');
        statusIcon.className = 'fas fa-exclamation-triangle';
        errorMessage.textContent = error || 'Unknown error';
        break;
      default:
        statusIndicator.classList.add('status-unknown');
        statusIcon.className = 'fas fa-question-circle';
    }
  }
  
  // Update motion data UI
  function updateMotionData(data) {
    // Check if data has the expected structure
    if (!data || !data.sensores) {
      console.error('Invalid data format received:', data);
      return;
    }
    
    const sensorData = data.sensores;
    const systemData = data.sistema || {};
    const studentData = data.estudiante || {};
    
    // Update motion status
    if (sensorData.motion_detected) {
      motionStatus.textContent = 'Motion Detected!';
      motionStatus.className = 'motion-active';
    } else {
      motionStatus.textContent = 'No Motion';
      motionStatus.className = 'motion-inactive';
    }
    
    // Update other fields
    matriculaValue.textContent = studentData.matricula || '-';
    motionCount.textContent = sensorData.motion_count || '0';
    timestampValue.textContent = systemData.timestamp ? `${systemData.timestamp} ms` : '-';
    alertValue.textContent = sensorData.motion_detected ? 'Yes' : 'No';
    
    // Update student information
    studentMatricula.textContent = studentData.matricula || '-';
    studentName.textContent = studentData.nombre || '-';
    systemVersion.textContent = systemData.version || '-';
    systemDevice.textContent = systemData.device || '-';
    
    // Update chart with the new data
    updateMotionChart(sensorData);
    
    // Add to history
    addToHistory({
      motion_detected: sensorData.motion_detected,
      motion_count: sensorData.motion_count,
      timestamp: systemData.timestamp,
      matricula: studentData.matricula,
      alert: sensorData.motion_detected
    });
  }
  
  // Update client disconnect data UI
  function updateDisconnectData(data) {
    // Update fields
    clientIdValue.textContent = data.clientId || '-';
    
    // Format timestamp
    let formattedTime = '-';
    if (data.timestamp) {
      try {
        const date = new Date(data.timestamp);
        formattedTime = date.toLocaleString();
      } catch (e) {
        formattedTime = data.timestamp;
      }
    }
    disconnectTimestampValue.textContent = formattedTime;
    disconnectMessageValue.textContent = data.message || '-';
    
    // Update chart
    updateDisconnectChart();
    
    // Add to history
    addToDisconnectHistory(data);
  }
  
  // Add motion data to history
  function addToHistory(data) {
    // Create timestamp
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    
    // Add to history array
    motionHistory.unshift({
      ...data,
      receivedAt: timeString
    });
    
    // Limit history size
    if (motionHistory.length > MAX_HISTORY_ITEMS) {
      motionHistory.pop();
    }
    
    // Update history UI
    updateHistoryUI();
  }
  
  // Update history UI
  function updateHistoryUI() {
    // Clear current history
    motionHistoryList.innerHTML = '';
    
    if (motionHistory.length === 0) {
      motionHistoryList.innerHTML = '<div class="empty-history">No motion events recorded yet</div>';
      return;
    }
    
    // Add each history item
    motionHistory.forEach(item => {
      const historyItem = document.createElement('div');
      historyItem.className = `history-item ${item.alert ? 'alert' : ''}`;
      
      historyItem.innerHTML = `
        <div>
          <strong>Motion ${item.motion_detected ? 'Detected' : 'Stopped'}</strong>
          ${item.alert ? ' <span class="alert-badge">ALERT!</span>' : ''}
          <br>
          <small>Count: ${item.motion_count || '0'}</small>
        </div>
        <div class="timestamp">${item.receivedAt}</div>
      `;
      
      motionHistoryList.appendChild(historyItem);
    });
  }
  
  // Listen for MQTT status updates
  socket.on('mqtt-status', (data) => {
    updateStatus(data.status, data.error);
  });
  
  // Listen for motion data
  socket.on('motion-data', (data) => {
    console.log('Received motion data:', data);
    updateMotionData(data);
  });
  
  // Listen for client disconnect data
  socket.on('client-disconnect', (data) => {
    console.log('Received client disconnect data:', data);
    updateDisconnectData(data);
  });
  
  // Handle reconnect button click
  reconnectBtn.addEventListener('click', () => {
    socket.emit('reconnect-mqtt');
    updateStatus('Connecting...', null);
  });
  
  // Remove the duplicate updateMotionData function and keep only one version
  
  // Initialize charts when DOM is loaded
  initMotionChart();
  initDisconnectChart();
  
  // Añadir manejo del tema oscuro
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  
  // Verificar si el botón existe antes de continuar
  if (themeToggleBtn) {
    const themeIcon = themeToggleBtn.querySelector('i');
    const themeText = themeToggleBtn.querySelector('span');
    
    // Verificar si hay una preferencia guardada
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    
    // Aplicar tema inicial
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
      themeIcon.className = 'fas fa-sun';
      themeText.textContent = 'Modo Claro';
      updateChartTheme();
    }
    
    // Manejar el cambio de tema
    themeToggleBtn.addEventListener('click', () => {
      document.body.classList.toggle('dark-mode');
      
      // Actualizar icono y texto
      if (document.body.classList.contains('dark-mode')) {
        themeIcon.className = 'fas fa-sun';
        themeText.textContent = 'Modo Claro';
        localStorage.setItem('darkMode', 'true');
      } else {
        themeIcon.className = 'fas fa-moon';
        themeText.textContent = 'Modo Oscuro';
        localStorage.setItem('darkMode', 'false');
      }
      
      // Actualizar tema de las gráficas
      updateChartTheme();
    });
  } else {
    console.error('Theme toggle button not found in the DOM');
  }
  
  // Función para actualizar el tema de las gráficas
  function updateChartTheme() {
    const isDark = document.body.classList.contains('dark-mode');
    
    // Actualizar colores de la gráfica de desconexiones
    if (disconnectChart) {
      // Asegurarse de que las propiedades existen antes de modificarlas
      if (!disconnectChart.options.scales.x.grid) disconnectChart.options.scales.x.grid = {};
      if (!disconnectChart.options.scales.y.grid) disconnectChart.options.scales.y.grid = {};
      
      disconnectChart.options.scales.x.grid.color = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
      disconnectChart.options.scales.y.grid.color = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
      disconnectChart.options.scales.x.ticks.color = isDark ? '#a0a0a0' : '#666';
      disconnectChart.options.scales.y.ticks.color = isDark ? '#a0a0a0' : '#666';
      
      if (disconnectChart.options.plugins && disconnectChart.options.plugins.title) {
        disconnectChart.options.plugins.title.color = isDark ? '#e1e1e1' : '#333';
      }
      
      disconnectChart.update();
    }
  }
});

// Manual data form handling
const manualDataForm = document.getElementById('manual-data-form');
const jsonEditor = document.getElementById('json-editor');
const topicSelector = document.getElementById('topic-selector');
const formStatus = document.getElementById('form-status');
const generateRandomBtn = document.getElementById('generate-random-btn');
const formatJsonBtn = document.getElementById('format-json-btn');
const jsonError = document.getElementById('json-error');

// Format JSON in the editor
function formatJson() {
  try {
    const json = JSON.parse(jsonEditor.value);
    jsonEditor.value = JSON.stringify(json, null, 2);
    jsonError.classList.remove('visible');
  } catch (error) {
    jsonError.textContent = `Invalid JSON: ${error.message}`;
    jsonError.classList.add('visible');
  }
}

// Add these new element references to your existing DOM element declarations
const lightLevelValue = document.getElementById('light-level-value');
const ledIntensityValue = document.getElementById('led-intensity-value');
const potentiometerValue = document.getElementById('potentiometer-value');
const autoModeValue = document.getElementById('auto-mode-value');
const locationValue = document.getElementById('location-value');
const projectValue = document.getElementById('project-value');
const wifiSsidValue = document.getElementById('wifi-ssid-value');

// Update the transformMotionData function in server.js
function transformMotionData(data) {
  // Transform the new motion data format to match the expected format in the frontend
  return {
    estudiante: {
      matricula: data.student_id || "2022371087",
      nombre: "Ricardo Torres Jimenez"
    },
    sensores: {
      motion_detected: data.sensor_data.auto_mode || false,
      motion_count: data.sensor_data.activations || 0,
      last_motion_timestamp: data.timestamp || 0,
      light_level: data.sensor_data.light_level || 0,
      led_intensity: data.sensor_data.led_intensity || 0,
      potentiometer: data.sensor_data.potentiometer || 0,
      auto_mode: data.sensor_data.auto_mode || false
    },
    sistema: {
      timestamp: data.timestamp || 0,
      version: data.device_info.version || "unknown",
      status: "active",
      device: data.device_info.device || "ESP32-PIR",
      location: data.device_info.location || "unknown",
      project: data.device_info.project || "unknown",
      wifi_ssid: data.device_info.wifi_ssid || "unknown"
    }
  };
}

// Update the updateMotionData function
function updateMotionData(data) {
  // Check if data has the expected structure
  if (!data || !data.sensores) {
    console.error('Invalid data format received:', data);
    return;
  }
  
  const sensorData = data.sensores;
  const systemData = data.sistema || {};
  const studentData = data.estudiante || {};
  
  // Update motion status
  if (sensorData.motion_detected) {
    motionStatus.textContent = 'Motion Detected!';
    motionStatus.className = 'motion-active';
  } else {
    motionStatus.textContent = 'No Motion';
    motionStatus.className = 'motion-inactive';
  }
  
  // Update basic fields
  matriculaValue.textContent = studentData.matricula || '-';
  motionCount.textContent = sensorData.motion_count || '0';
  timestampValue.textContent = systemData.timestamp ? `${systemData.timestamp} ms` : '-';
  alertValue.textContent = sensorData.motion_detected ? 'Yes' : 'No';
  
  // Update student information
  studentMatricula.textContent = studentData.matricula || '-';
  studentName.textContent = studentData.nombre || '-';
  systemVersion.textContent = systemData.version || '-';
  systemDevice.textContent = systemData.device || '-';
  
  // Update sensor data fields
  if (lightLevelValue) {
    lightLevelValue.textContent = sensorData.light_level !== undefined ? sensorData.light_level : '-';
    ledIntensityValue.textContent = sensorData.led_intensity !== undefined ? sensorData.led_intensity : '-';
    potentiometerValue.textContent = sensorData.potentiometer !== undefined ? sensorData.potentiometer : '-';
    autoModeValue.textContent = sensorData.auto_mode !== undefined ? (sensorData.auto_mode ? 'On' : 'Off') : '-';
  }
  
  // Update device info fields
  if (locationValue) {
    locationValue.textContent = systemData.location || '-';
    projectValue.textContent = systemData.project || '-';
    wifiSsidValue.textContent = systemData.wifi_ssid || '-';
  }
  
  // Update chart with the new data
  updateMotionChart(sensorData);
  
  // Add to history
  addToHistory({
    motion_detected: sensorData.motion_detected,
    motion_count: sensorData.motion_count,
    timestamp: systemData.timestamp,
    matricula: studentData.matricula,
    alert: sensorData.motion_detected,
    light_level: sensorData.light_level,
    led_intensity: sensorData.led_intensity,
    auto_mode: sensorData.auto_mode
  });
}

// Update the generateSampleData function to include the new potency topic
function generateSampleData() {
  const selectedTopic = topicSelector.value;
  
  if (selectedTopic === '/class/IDGS11/2022371087/data') {
    // Original data format
    const sampleData = {
      "estudiante": {
        "matricula": "2022371087",
        "nombre": "Ricardo Torres Jimenez"
      },
      "sensores": {
        "motion_detected": Math.random() > 0.5,
        "motion_count": Math.floor(Math.random() * 5),
        "last_motion_timestamp": Math.floor(Math.random() * 1000)
      },
      "sistema": {
        "timestamp": Math.floor(Math.random() * 1000),
        "version": "v5.4.1",
        "status": "active",
        "device": "ESP32-PIR"
      }
    };
    
    jsonEditor.value = JSON.stringify(sampleData, null, 2);
  } else if (selectedTopic === '/class/IDGS11/2022371087/motion') {
    // Motion data format
    const sampleData = {
      "device_id": "Ricardo_esp32",
      "student_id": "2022371087",
      "timestamp": Math.floor(Math.random() * 1000),
      "sensor_data": {
        "light_level": Math.floor(Math.random() * 100),
        "potentiometer": Math.floor(Math.random() * 1024),
        "led_intensity": Math.floor(Math.random() * 1024),
        "auto_mode": Math.random() > 0.5,
        "activations": Math.floor(Math.random() * 10)
      },
      "device_info": {
        "version": "v1.0.12",
        "location": "lab_iot",
        "project": "illumination_control",
        "wifi_ssid": "AEUT"
      }
    };
    
    jsonEditor.value = JSON.stringify(sampleData, null, 2);
  } else if (selectedTopic === '/class/IDGS11/2022371087/potency') {
    // Potency data format - similar to motion but with focus on potentiometer values
    const sampleData = {
      "device_id": "Ricardo_esp32",
      "student_id": "2022371087",
      "timestamp": Math.floor(Math.random() * 1000),
      "sensor_data": {
        "light_level": Math.floor(Math.random() * 100),
        "potentiometer": Math.floor(Math.random() * 1024),
        "led_intensity": Math.floor(Math.random() * 1024),
        "auto_mode": false,
        "activations": 0
      },
      "device_info": {
        "version": "v1.0.12",
        "location": "lab_iot",
        "project": "illumination_control",
        "wifi_ssid": "AEUT"
      }
    };
    
    jsonEditor.value = JSON.stringify(sampleData, null, 2);
  } else if (selectedTopic === '/clients/disconnect') {
    // Original disconnect data format
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 10);
    const clientId = `mqtt_dashboard_${timestamp}_${randomString}`;
    
    const messages = [
      "Client disconnected abnormally",
      "Connection lost due to network failure",
      "Client timeout after inactivity",
      "Connection closed by client",
      "Broker initiated disconnect",
      "Authentication failure",
      "Session expired"
    ];
    
    const message = messages[Math.floor(Math.random() * messages.length)];
    
    const sampleData = {
      "clientId": clientId,
      "message": message,
      "timestamp": new Date().toISOString()
    };
    
    jsonEditor.value = JSON.stringify(sampleData, null, 2);
  }
  
  // Show animation
  generateRandomBtn.classList.add('animate-click');
  setTimeout(() => {
    generateRandomBtn.classList.remove('animate-click');
  }, 300);
}

// Initialize with sample data
function initializeForm() {
  generateSampleData();
  
  // Add event listeners
  formatJsonBtn.addEventListener('click', formatJson);
  topicSelector.addEventListener('change', generateSampleData);
  generateRandomBtn.addEventListener('click', generateSampleData);
}

// Handle form submission
manualDataForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  try {
    // Parse JSON data
    const jsonData = JSON.parse(jsonEditor.value);
    jsonError.classList.remove('visible');
    
    // Show loading state
    formStatus.textContent = 'Sending data...';
    formStatus.className = 'form-status loading';
    
    const requestBody = {
      topic: topicSelector.value,
      data: jsonData
    };
    
    console.log('Sending data to server:', requestBody);
    
    // Send data to server with explicit content type and stringified body
    const response = await fetch('/api/send-mqtt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });
    
    // Get response as text first to avoid JSON parsing errors
    const responseText = await response.text();
    console.log('Server response text:', responseText);
    
    let responseData;
    
    try {
      // Try to parse as JSON if possible
      responseData = JSON.parse(responseText);
      console.log('Parsed response data:', responseData);
    } catch (e) {
      console.error('Error parsing response as JSON:', e);
      // If not JSON, use text as is
      responseData = { message: responseText || 'Unknown server response' };
    }
    
    if (response.ok) {
      // Show success message
      formStatus.textContent = 'Data sent successfully!';
      formStatus.className = 'form-status success';
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        formStatus.textContent = '';
        formStatus.className = 'form-status';
      }, 3000);
      
      // Generate new sample data
      generateSampleData();
    } else {
      // Format error message
      const errorMessage = responseData.message || `Server error (${response.status})`;
      throw new Error(errorMessage);
    }
  } catch (error) {
    console.error('Error sending data:', error);
    
    if (error.name === 'SyntaxError') {
      // JSON parsing error
      jsonError.textContent = `Invalid JSON: ${error.message}`;
      jsonError.classList.add('visible');
    }
    
    // Show error message
    formStatus.textContent = `Error: ${error.message}`;
    formStatus.className = 'form-status error';
    
    // Clear error message after 5 seconds
    setTimeout(() => {
      formStatus.textContent = '';
      formStatus.className = 'form-status';
    }, 5000);
  }
});

// Initialize form when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Initialize the form if elements exist
  if (manualDataForm && jsonEditor && topicSelector) {
    initializeForm();
  }
  
  // Add animation for button click
  const addClickAnimation = (button) => {
    button.addEventListener('click', () => {
      button.classList.add('animate-click');
      setTimeout(() => {
        button.classList.remove('animate-click');
      }, 300);
    });
  };
  
  // Add animation to send button
  const sendBtn = manualDataForm.querySelector('.send-btn');
  addClickAnimation(sendBtn);
});
