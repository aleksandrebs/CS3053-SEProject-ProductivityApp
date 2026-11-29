import { Modal, View, Text, StyleSheet } from 'react-native';
import { F, line, useTheme } from '../theme';
import { OutlineButton, PrimaryButton } from './ui';

// Small message box (errors, "Redeemed" + code). Uses the same card + mint button as the app.
// With onConfirm it asks a question: [cancelLabel] [confirmLabel]
export default function PopupAlert({ visible, title, message, onClose, onConfirm, confirmLabel = 'OK', cancelLabel = 'Cancel' }) {
    const { t } = useTheme();
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <View style={[styles.card, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
                    <Text style={[styles.title, { color: t.ink }]}>{title || 'Notice'}</Text>
                    <Text style={[styles.message, { color: t.muted }]}>{message}</Text>
                    {onConfirm ? (
                        <View style={styles.row}>
                            <OutlineButton label={cancelLabel} onPress={onClose} style={styles.half} />
                            <PrimaryButton label={confirmLabel} onPress={onConfirm} style={styles.half} />
                        </View>
                    ) : (
                        <PrimaryButton label="OK" onPress={onClose} />
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(14,26,23,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
    },
    card: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 24,
        borderWidth: 1,
        paddingTop: 28,
        paddingHorizontal: 24,
        paddingBottom: 20,
    },
    title: { fontSize: 18, fontFamily: F.bold, marginBottom: 10, textAlign: 'center' },
    message: { fontSize: 15, lineHeight: 22, fontFamily: F.regular, textAlign: 'center', marginBottom: 24 },
    row: { flexDirection: 'row', gap: 12 },
    half: { flex: 1, flexBasis: 0 },
});
