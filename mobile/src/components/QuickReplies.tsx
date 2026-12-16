import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HaloButton } from './HaloButton';

export function QuickReplies({
  replies,
  disabled,
  onReply,
}: {
  replies: string[];
  disabled: boolean;
  onReply: (reply: string) => void;
}) {
  if (!replies.length) return null;
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}
      >
        {replies.map((reply, index) => (
          <HaloButton
            key={reply + index}
            title={reply}
            disabled={disabled}
            secondary
            onPress={() => onReply(reply)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { minHeight: 44 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
});
