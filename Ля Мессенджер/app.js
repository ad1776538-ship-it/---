import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView
} from 'react-native';
import BluetoothChatService from './services/bluetoothChat';

// Генерация случайного анонимного ника: anon_123
const generateAnonymousNickname = () => {
  const randomNum = Math.floor(Math.random() * 1000);
  return `anon_${randomNum}`;
};

export default function App() {
  const [nickname, setNickname] = useState('');
  const [isStarted, setIsStarted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [peers, setPeers] = useState([]);
  const flatListRef = useRef();

  // АВТОМАТИЧЕСКИЙ ЗАПУСК ПРИ ОТКРЫТИИ
  useEffect(() => {
    const autoStart = async () => {
      const autoNick = generateAnonymousNickname();
      setNickname(autoNick);
      const success = await BluetoothChatService.start(autoNick);
      if (success) {
        setIsStarted(true);
      } else {
        Alert.alert('Ошибка', 'Не удалось запустить Bluetooth. Проверьте, включён ли Bluetooth.');
      }
    };
    autoStart();
  }, []);

  // ПОДПИСКА НА СООБЩЕНИЯ
  useEffect(() => {
    if (!isStarted) return;

    const unsubscribe = BluetoothChatService.onMessage((msg) => {
      setMessages(prev => [...prev, {
        id: msg.id || Date.now().toString(),
        text: msg.content,
        sender: msg.sender,
        time: new Date(msg.timestamp || Date.now())
      }]);
    });

    const interval = setInterval(async () => {
      const nearby = await BluetoothChatService.getNearbyPeers();
      setPeers(nearby);
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(interval);
      BluetoothChatService.stop();
    };
  }, [isStarted]);

  const sendMessage = async () => {
    if (inputText.trim()) {
      await BluetoothChatService.sendPublicMessage(inputText);
      setInputText('');
    }
  };

  // ЭКРАН ЗАГРУЗКИ
  if (!isStarted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.title}>🎓 Ля Мессенджер</Text>
          <Text style={styles.subtitle}>Анонимный Bluetooth-чат</Text>
          <Text style={styles.loadingText}>Запуск Bluetooth...</Text>
          <Text style={styles.hint}>
            Убедитесь, что Bluetooth включён{'\n'}
            Ваш ник: {nickname || 'генерация...'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ОСНОВНОЙ ЭКРАН ЧАТА
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📱 Ля Мессенджер</Text>
        <Text style={styles.nicknameBadge}>Вы: {nickname}</Text>
        <Text style={styles.peerCount}>👥 Рядом: {peers.length}</Text>
      </View>
      
      {peers.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.peersBar}>
          {peers.map((peer) => (
            <View key={peer.id} style={styles.peerChip}>
              <Text style={styles.peerName}>📱 {peer.name}</Text>
            </View>
          ))}
        </ScrollView>
      )}
      
      <FlatList
        ref={flatListRef}
        style={styles.messagesList}
        data={messages}
        keyExtractor={(item) => item.id}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        renderItem={({ item }) => (
          <View style={[
            styles.messageBubble,
            item.sender === nickname ? styles.myBubble : styles.otherBubble
          ]}>
            <Text style={styles.senderName}>{item.sender}</Text>
            <Text style={styles.messageText}>{item.text}</Text>
            <Text style={styles.messageTime}>
              {item.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        )}
      />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <TextInput
          style={styles.input}
          placeholder="Сообщение..."
          placeholderTextColor="#555"
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// СТИЛИ (чёрный фон, белый текст)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#000000' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#ffffff', marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#aaaaaa', marginBottom: 40 },
  loadingText: { fontSize: 18, color: '#ffffff', marginBottom: 20 },
  hint: { color: '#666666', textAlign: 'center', fontSize: 14 },
  header: { padding: 15, backgroundColor: '#111111', borderBottomWidth: 1, borderBottomColor: '#222222', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#ffffff', marginBottom: 5 },
  nicknameBadge: { fontSize: 12, color: '#00b4d8', marginBottom: 5 },
  peerCount: { fontSize: 14, color: '#aaaaaa' },
  peersBar: { maxHeight: 50, paddingHorizontal: 10, backgroundColor: '#0a0a0a' },
  peerChip: { backgroundColor: '#1a1a1a', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, marginHorizontal: 5, marginVertical: 8 },
  peerName: { color: '#00b4d8', fontSize: 12 },
  messagesList: { flex: 1, paddingHorizontal: 10 },
  messageBubble: { maxWidth: '80%', padding: 10, borderRadius: 15, marginVertical: 5 },
  myBubble: { backgroundColor: '#00b4d8', alignSelf: 'flex-end' },
  otherBubble: { backgroundColor: '#1a1a1a', alignSelf: 'flex-start' },
  senderName: { fontSize: 12, color: '#dddddd', marginBottom: 3 },
  messageText: { fontSize: 16, color: '#ffffff' },
  messageTime: { fontSize: 10, color: '#aaaaaa', marginTop: 4, alignSelf: 'flex-end' },
  inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: '#111111', borderTopWidth: 1, borderTopColor: '#222222' },
  input: { flex: 1, backgroundColor: '#1a1a1a', borderRadius: 25, paddingHorizontal: 15, paddingVertical: 10, color: '#ffffff', fontSize: 16 },
  sendButton: { backgroundColor: '#00b4d8', width: 45, height: 45, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  sendButtonText: { color: '#ffffff', fontSize: 20 },
});