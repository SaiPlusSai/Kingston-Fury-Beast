import React from 'react';
import { Button, ScrollView, StyleSheet, View } from 'react-native';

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
          <Button
            key={reply + index}
            title={reply}
            disabled={disabled}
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
