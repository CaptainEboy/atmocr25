import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { CreditCard, User, Calendar, Lock } from 'lucide-react-native';

interface CardDetails {
  cardNumber: string;
  cardholderName: string;
  expiryDate: string;
  cvv: string;
  cardType?: string;
}

interface CardDetailsFormProps {
  initialData?: Partial<CardDetails>;
  onSave: (details: CardDetails) => void;
  onCancel: () => void;
}

export default function CardDetailsForm({
  initialData,
  onSave,
  onCancel,
}: CardDetailsFormProps) {
  const [cardNumber, setCardNumber] = useState(initialData?.cardNumber || '');
  const [cardholderName, setCardholderName] = useState(
    initialData?.cardholderName || ''
  );
  const [expiryDate, setExpiryDate] = useState(initialData?.expiryDate || '');
  const [cvv, setCvv] = useState(initialData?.cvv || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, '');
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
    return formatted.slice(0, 19);
  };

  const formatExpiryDate = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    return cleaned;
  };

  const detectCardType = (number: string): string => {
    const cleaned = number.replace(/\s/g, '');
    if (/^4/.test(cleaned)) return 'Visa';
    if (/^5[1-5]/.test(cleaned)) return 'Mastercard';
    if (/^3[47]/.test(cleaned)) return 'American Express';
    if (/^6(?:011|5)/.test(cleaned)) return 'Discover';
    return 'Unknown';
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    const cleanedCardNumber = cardNumber.replace(/\s/g, '');
    if (!cleanedCardNumber) {
      newErrors.cardNumber = 'Card number is required';
    } else if (cleanedCardNumber.length < 13 || cleanedCardNumber.length > 19) {
      newErrors.cardNumber = 'Invalid card number';
    } else if (!/^\d+$/.test(cleanedCardNumber)) {
      newErrors.cardNumber = 'Card number must contain only digits';
    }

    if (!cardholderName.trim()) {
      newErrors.cardholderName = 'Cardholder name is required';
    } else if (cardholderName.trim().length < 3) {
      newErrors.cardholderName = 'Name must be at least 3 characters';
    }

    const cleanedExpiry = expiryDate.replace(/\D/g, '');
    if (!expiryDate) {
      newErrors.expiryDate = 'Expiry date is required';
    } else if (cleanedExpiry.length !== 4) {
      newErrors.expiryDate = 'Invalid expiry date (MM/YY)';
    } else {
      const month = parseInt(cleanedExpiry.slice(0, 2));
      const year = parseInt('20' + cleanedExpiry.slice(2));
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth() + 1;

      if (month < 1 || month > 12) {
        newErrors.expiryDate = 'Invalid month';
      } else if (
        year < currentYear ||
        (year === currentYear && month < currentMonth)
      ) {
        newErrors.expiryDate = 'Card has expired';
      }
    }

    if (!cvv) {
      newErrors.cvv = 'CVV is required';
    } else if (!/^\d{3,4}$/.test(cvv)) {
      newErrors.cvv = 'CVV must be 3 or 4 digits';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (validateForm()) {
      const cardType = detectCardType(cardNumber);
      onSave({
        cardNumber: cardNumber.replace(/\s/g, ''),
        cardholderName: cardholderName.trim(),
        expiryDate,
        cvv,
        cardType,
      });
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <CreditCard size={32} color="#007AFF" />
          <Text style={styles.title}>Card Details</Text>
          <Text style={styles.subtitle}>
            Enter or verify your card information
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <View style={styles.labelContainer}>
              <CreditCard size={18} color="#666" />
              <Text style={styles.label}>Card Number</Text>
            </View>
            <TextInput
              style={[styles.input, errors.cardNumber && styles.inputError]}
              placeholder="1234 5678 9012 3456"
              value={cardNumber}
              onChangeText={(text) =>
                setCardNumber(formatCardNumber(text))
              }
              keyboardType="numeric"
              maxLength={19}
            />
            {errors.cardNumber && (
              <Text style={styles.errorText}>{errors.cardNumber}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.labelContainer}>
              <User size={18} color="#666" />
              <Text style={styles.label}>Cardholder Name</Text>
            </View>
            <TextInput
              style={[
                styles.input,
                errors.cardholderName && styles.inputError,
              ]}
              placeholder="JOHN DOE"
              value={cardholderName}
              onChangeText={setCardholderName}
              autoCapitalize="characters"
            />
            {errors.cardholderName && (
              <Text style={styles.errorText}>{errors.cardholderName}</Text>
            )}
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <View style={styles.labelContainer}>
                <Calendar size={18} color="#666" />
                <Text style={styles.label}>Expiry Date</Text>
              </View>
              <TextInput
                style={[styles.input, errors.expiryDate && styles.inputError]}
                placeholder="MM/YY"
                value={expiryDate}
                onChangeText={(text) =>
                  setExpiryDate(formatExpiryDate(text))
                }
                keyboardType="numeric"
                maxLength={5}
              />
              {errors.expiryDate && (
                <Text style={styles.errorText}>{errors.expiryDate}</Text>
              )}
            </View>

            <View style={[styles.inputGroup, styles.halfWidth]}>
              <View style={styles.labelContainer}>
                <Lock size={18} color="#666" />
                <Text style={styles.label}>CVV</Text>
              </View>
              <TextInput
                style={[styles.input, errors.cvv && styles.inputError]}
                placeholder="123"
                value={cvv}
                onChangeText={(text) => setCvv(text.replace(/\D/g, ''))}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
              {errors.cvv && (
                <Text style={styles.errorText}>{errors.cvv}</Text>
              )}
            </View>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Your card information is encrypted and stored securely
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.buttonSecondary]}
            onPress={onCancel}>
            <Text style={styles.buttonSecondaryText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={handleSave}>
            <Text style={styles.buttonText}>Save Card</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  inputError: {
    borderColor: '#ff3b30',
  },
  errorText: {
    fontSize: 12,
    color: '#ff3b30',
    marginTop: 4,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  infoBox: {
    backgroundColor: '#f0f9ff',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#007AFF',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  button: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  buttonSecondaryText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
