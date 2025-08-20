const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mqtt = require('mqtt');
const path = require('path');

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Add these middleware configurations BEFORE any route definitions
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// MQTT connection options
const mqttOptions = {
  host: 'l46d1e5e.ala.us-east-1.emqxsl.com',
  port: 8883,
  protocol: 'mqtts',
  username: 'big-data-001',
  password: '1Q2W3E4R5T6Y',
  rejectUnauthorized: false // Set to true in production with proper certificates
};

// Initialize connection status
let connectionStatus = 'Disconnected';
let connectionError = null;

// Connect to MQTT broker
function connectMqtt() {
  console.log('Attempting to connect to MQTT broker...');
  connectionStatus = 'Connecting...';
  connectionError = null;
  
  const client = mqtt.connect(mqttOptions);
  
  client.on('connect', () => {
    console.log('Connected to MQTT broker successfully!');
    connectionStatus = 'Connected';
    connectionError = null;
    io.emit('mqtt-status', { status: connectionStatus, error: connectionError });
    
    // Subscribe to the data topic
    client.subscribe('/class/IDGS11/2022371087/data', (err) => {
      if (!err) {
        console.log('Successfully subscribed to data topic');
      } else {
        console.error('Error subscribing to topic:', err);
      }
    });
    
    // Subscribe to the motion topic
    client.subscribe('/class/IDGS11/2022371087/motion', (err) => {
      if (!err) {
        console.log('Successfully subscribed to motion topic');
      } else {
        console.error('Error subscribing to motion topic:', err);
      }
    });
    
    // Subscribe to the new potency topic
    client.subscribe('/class/IDGS11/2022371087/potency', (err) => {
      if (!err) {
        console.log('Successfully subscribed to potency topic');
      } else {
        console.error('Error subscribing to potency topic:', err);
      }
    });
    
    // Subscribe to the clients disconnect topic
    client.subscribe('/clients/disconnect', (err) => {
      if (!err) {
        console.log('Successfully subscribed to clients disconnect topic');
      } else {
        console.error('Error subscribing to clients disconnect topic:', err);
      }
    });
  });
  
  client.on('message', (topic, message) => {
    console.log(`Received message on topic ${topic}: ${message.toString()}`);
    try {
      const data = JSON.parse(message.toString());
      
      // Route messages to appropriate socket events based on topic
      if (topic === '/class/IDGS11/2022371087/data') {
        io.emit('motion-data', data);
      } else if (topic === '/class/IDGS11/2022371087/motion') {
        io.emit('motion-data', transformMotionData(data));
      } else if (topic === '/class/IDGS11/2022371087/potency') {
        // For potency topic, transform the data to match expected format
        io.emit('motion-data', transformMotionData(data));
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });
  
  client.on('error', (err) => {
    console.error('MQTT connection error:', err.message);
    connectionStatus = 'Error';
    connectionError = err.message;
    io.emit('mqtt-status', { status: connectionStatus, error: connectionError });
  });
  
  client.on('close', () => {
    console.log('MQTT connection closed');
    connectionStatus = 'Disconnected';
    io.emit('mqtt-status', { status: connectionStatus, error: connectionError });
  });
  
  return client;
}

// Socket.io connection
io.on('connection', (socket) => {
  console.log('New client connected');
  
  // Send current MQTT status to new client
  socket.emit('mqtt-status', { status: connectionStatus, error: connectionError });
  
  // Handle reconnect request
  socket.on('reconnect-mqtt', () => {
    if (mqttClient) {
      mqttClient.end();
    }
    mqttClient = connectMqtt();
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Initialize MQTT client
let mqttClient = connectMqtt();

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


// Function to transform motion data to match the expected format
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
      device: data.device_id || "ESP32-PIR",
      location: data.device_info.location || "unknown",
      project: data.device_info.project || "unknown",
      wifi_ssid: data.device_info.wifi_ssid || "unknown"
    }
  };
}

// API endpoint to send MQTT messages
app.post('/api/send-mqtt', (req, res) => {
  try {
    const { topic, data } = req.body;
    
    if (!topic || !data) {
      return res.status(400).json({ message: 'Topic and data are required' });
    }
    
    console.log(`Publishing to topic ${topic}:`, data);
    
    // Publish to MQTT topic
    mqttClient.publish(topic, JSON.stringify(data), { qos: 0 }, (err) => {
      if (err) {
        console.error('Error publishing message:', err);
        return res.status(500).json({ message: 'Failed to publish message' });
      }
      
      // If the topic is for motion data, emit to socket
      if (topic === '/class/IDGS11/2022371087/data') {
        io.emit('motion-data', data);
      } else if (topic === '/class/IDGS11/2022371087/motion' || topic === '/class/IDGS11/2022371087/potency') {
        io.emit('motion-data', transformMotionData(data));
      }
      
      res.status(200).json({ message: 'Message published successfully' });
    });
  } catch (error) {
    console.error('Error in /api/send-mqtt endpoint:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});