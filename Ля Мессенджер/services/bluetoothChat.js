import BitchatAPI from 'expo-bitchat';

class BluetoothChatService {
  constructor() {
    this.messageListeners = [];
    this.nickname = null;
  }

  async start(nickname) {
    try {
      this.nickname = nickname;
      await BitchatAPI.startServices(nickname);
      this.setupListeners();
      return true;
    } catch (error) {
      console.error('Ошибка:', error);
      return false;
    }
  }

  async stop() {
    await BitchatAPI.stopServices();
    this.messageListeners = [];
  }

  setupListeners() {
    BitchatAPI.addMessageListener((message) => {
      this.messageListeners.forEach(listener => listener(message));
    });
  }

  async sendPublicMessage(text, channel = '#lya') {
    await BitchatAPI.sendMessage(text, [], channel);
  }

  async getNearbyPeers() {
    const peers = await BitchatAPI.getConnectedPeers();
    return Object.entries(peers).map(([id, name]) => ({ id, name }));
  }

  onMessage(callback) {
    this.messageListeners.push(callback);
    return () => {
      this.messageListeners = this.messageListeners.filter(cb => cb !== callback);
    };
  }
}

export default new BluetoothChatService();