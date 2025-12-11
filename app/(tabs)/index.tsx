import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { CreditCard, Camera, Plus, Trash2, LogOut } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CardScanner from '@/components/CardScanner';
import CardDetailsForm from '@/components/CardDetailsForm';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Card } from '@/types/database';

export default function CardsScreen() {
  const router = useRouter();
  const { session, loading: authLoading, signOut } = useAuth();
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [showScanner, setShowScanner] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [scannedImageUri, setScannedImageUri] = useState<string | null>(null);
  const [scannedDetails, setScannedDetails] = useState<any>(null);

  useEffect(() => {
    if (!authLoading) {
      if (session) {
        loadCards();
      } else {
        router.replace('/login');
      }
    }
  }, [session, authLoading]);

  const loadCards = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('cards')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCards(data || []);
    } catch (error) {
      console.error('Error loading cards:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCapture = (imageUri: string, details?: any) => {
    setScannedImageUri(imageUri);
    setScannedDetails(details || {});
    setShowScanner(false);
    setShowForm(true);
  };

  const handleSaveCard = async (details: {
    cardNumber: string;
    cardholderName: string;
    expiryDate: string;
    cvv: string;
    cardType?: string;
  }) => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        alert('Please sign in to save cards');
        return;
      }

      const { error } = await supabase.from('cards').insert({
        user_id: user.id,
        card_number: details.cardNumber,
        cardholder_name: details.cardholderName,
        expiry_date: details.expiryDate,
        cvv: details.cvv,
        card_type: details.cardType || 'Unknown',
      });

      if (error) throw error;

      setShowForm(false);
      setScannedImageUri(null);
      loadCards();
    } catch (error) {
      console.error('Error saving card:', error);
      alert('Failed to save card. Please try again.');
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    try {
      const { error } = await supabase.from('cards').delete().eq('id', cardId);

      if (error) throw error;
      loadCards();
    } catch (error) {
      console.error('Error deleting card:', error);
      alert('Failed to delete card. Please try again.');
    }
  };

  const handleLogout = async () => {
    await signOut();
    router.replace('/login');
  };

  const maskCardNumber = (cardNumber: string): string => {
    if (cardNumber.length < 4) return cardNumber;
    return '**** **** **** ' + cardNumber.slice(-4);
  };

  const getCardIcon = (cardType: string) => {
    return <CreditCard size={24} color="#fff" />;
  };

  const getCardColor = (cardType: string): string => {
    const colors: Record<string, string> = {
      Visa: '#1A1F71',
      Mastercard: '#EB001B',
      'American Express': '#006FCF',
      Discover: '#FF6000',
      Unknown: '#333',
    };
    return colors[cardType] || colors.Unknown;
  };

  if (authLoading || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>My Cards</Text>
            <Text style={styles.headerSubtitle}>
              Manage your payment methods securely
            </Text>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}>
            <LogOut size={20} color="#ff3b30" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.cardsList} contentContainerStyle={styles.cardsListContent}>
        {cards.length === 0 ? (
          <View style={styles.emptyState}>
            <CreditCard size={64} color="#ccc" />
            <Text style={styles.emptyStateTitle}>No Cards Added</Text>
            <Text style={styles.emptyStateText}>
              Add your first card by scanning or entering manually
            </Text>
          </View>
        ) : (
          cards.map((card) => (
            <View
              key={card.id}
              style={[
                styles.card,
                { backgroundColor: getCardColor(card.card_type) },
              ]}>
              <View style={styles.cardHeader}>
                {getCardIcon(card.card_type)}
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteCard(card.id)}>
                  <Trash2 size={18} color="#fff" />
                </TouchableOpacity>
              </View>
              <Text style={styles.cardNumber}>
                {maskCardNumber(card.card_number)}
              </Text>
              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.cardLabel}>CARDHOLDER</Text>
                  <Text style={styles.cardInfo}>{card.cardholder_name}</Text>
                </View>
                <View style={styles.cardExpiry}>
                  <Text style={styles.cardLabel}>EXPIRES</Text>
                  <Text style={styles.cardInfo}>{card.expiry_date}</Text>
                </View>
              </View>
              <Text style={styles.cardType}>{card.card_type}</Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonPrimary]}
          onPress={() => setShowScanner(true)}>
          <Camera size={24} color="#fff" />
          <Text style={styles.actionButtonText}>Scan Card</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonSecondary]}
          onPress={() => setShowForm(true)}>
          <Plus size={24} color="#007AFF" />
          <Text style={styles.actionButtonTextSecondary}>Add Manually</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showScanner}
        animationType="slide"
        onRequestClose={() => setShowScanner(false)}>
        <CardScanner
          onCapture={handleCapture}
          onClose={() => setShowScanner(false)}
        />
      </Modal>

      <Modal
        visible={showForm}
        animationType="slide"
        onRequestClose={() => {
          setShowForm(false);
          setScannedImageUri(null);
          setScannedDetails(null);
        }}>
        <CardDetailsForm
          initialData={{
            cardNumber: scannedDetails?.cardNumber || '',
            cardholderName: scannedDetails?.cardholderName || '',
            expiryDate: scannedDetails?.expiryDate || '',
            cvv: scannedDetails?.cvv || '',
          }}
          onSave={handleSaveCard}
          onCancel={() => {
            setShowForm(false);
            setScannedImageUri(null);
            setScannedDetails(null);
          }}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  logoutButton: {
    padding: 8,
  },
  cardsList: {
    flex: 1,
  },
  cardsListContent: {
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
    maxWidth: 280,
  },
  card: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    minHeight: 200,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardNumber: {
    fontSize: 22,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: 2,
    marginBottom: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
    letterSpacing: 1,
  },
  cardInfo: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  cardExpiry: {
    alignItems: 'flex-end',
  },
  cardType: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  actions: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonPrimary: {
    backgroundColor: '#007AFF',
  },
  actionButtonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
    marginTop: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
});
