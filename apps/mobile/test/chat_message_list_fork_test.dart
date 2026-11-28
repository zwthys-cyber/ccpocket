import 'package:ccpocket/features/chat_session/widgets/chat_message_list.dart';
import 'package:ccpocket/models/messages.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('shows timestamps once for nearby messages and skips result rows', () {
    final entries = <ChatEntry>[
      ServerChatEntry(_result(), timestamp: DateTime(2026, 11, 28, 4, 47)),
      UserChatEntry('next question', timestamp: DateTime(2026, 11, 28, 4, 48)),
      ServerChatEntry(
        _assistant('reply'),
        timestamp: DateTime(2026, 11, 28, 4, 48, 15),
      ),
      UserChatEntry(
        'follow-up',
        timestamp: DateTime(2026, 11, 28, 4, 48, 40),
      ),
      ServerChatEntry(
        _toolAssistant('call'),
        timestamp: DateTime(2026, 11, 28, 4, 51),
      ),
      ServerChatEntry(
        _assistant('later answer'),
        timestamp: DateTime(2026, 11, 28, 4, 52),
      ),
      ServerChatEntry(_result(), timestamp: DateTime(2026, 11, 28, 4, 53)),
      UserChatEntry('another turn', timestamp: DateTime(2026, 11, 28, 4, 54)),
    ];

    expect(chatTimestampEntryIndices(entries), {1, 5, 7});
  });

  group('shouldShowForkForAssistant', () {
    test('only returns true for the assistant message before result', () {
      final first = _assistant('a1');
      final second = _assistant('a2');
      final entries = <ChatEntry>[
        UserChatEntry('hello'),
        ServerChatEntry(first),
        ServerChatEntry(_toolResult('tool1')),
        ServerChatEntry(second),
        ServerChatEntry(_toolResult('tool2')),
        ServerChatEntry(_result()),
      ];

      expect(shouldShowForkForAssistant(entries, 1), isFalse);
      expect(shouldShowForkForAssistant(entries, 3), isTrue);
      expect(forkableAssistantEntryIndices(entries), {3});
    });

    test('does not show fork before the next user turn', () {
      final entries = <ChatEntry>[
        UserChatEntry('first'),
        ServerChatEntry(_assistant('a1')),
        UserChatEntry('second'),
        ServerChatEntry(_assistant('a2')),
      ];

      expect(shouldShowForkForAssistant(entries, 1), isFalse);
      expect(shouldShowForkForAssistant(entries, 3), isFalse);
      expect(forkableAssistantEntryIndices(entries), isEmpty);
    });

    test('precomputes the last assistant before each result boundary', () {
      final entries = <ChatEntry>[
        ServerChatEntry(_assistant('a1')),
        ServerChatEntry(_result()),
        ServerChatEntry(_assistant('a2')),
        ServerChatEntry(_toolResult('tool')),
        ServerChatEntry(_result()),
      ];

      expect(forkableAssistantEntryIndices(entries), {0, 2});
    });
  });

  group('successResultFallbackEntryIndices', () {
    test('uses result text when the final assistant message is missing', () {
      final entries = <ChatEntry>[
        UserChatEntry('inspect this'),
        ServerChatEntry(_toolAssistant('tool-call')),
        ServerChatEntry(_toolResult('tool-call')),
        ServerChatEntry(_result(result: 'Final summary')),
      ];

      expect(successResultFallbackEntryIndices(entries), {3});
    });

    test('does not duplicate result text already shown by an assistant', () {
      final entries = <ChatEntry>[
        UserChatEntry('inspect this'),
        ServerChatEntry(_assistantWithText('final', 'Final summary')),
        ServerChatEntry(_result(result: 'Final summary')),
      ];

      expect(successResultFallbackEntryIndices(entries), isEmpty);
    });

    test(
      'does not duplicate a final answer split across assistant entries',
      () {
        final entries = <ChatEntry>[
          UserChatEntry('inspect this'),
          ServerChatEntry(_assistantWithText('progress', 'Checking files')),
          ServerChatEntry(_assistantWithText('final-1', 'First paragraph')),
          ServerChatEntry(_assistantWithText('final-2', 'Second paragraph')),
          ServerChatEntry(
            _result(result: 'First paragraph\n\nSecond paragraph'),
          ),
        ];

        expect(successResultFallbackEntryIndices(entries), isEmpty);
      },
    );

    test(
      'separates completed turns when restored user entries are missing',
      () {
        final entries = <ChatEntry>[
          ServerChatEntry(_assistantWithText('first', 'First answer')),
          ServerChatEntry(_result(result: 'First answer')),
          ServerChatEntry(_assistantWithText('second', 'Second answer')),
          ServerChatEntry(_result(result: 'Second answer')),
        ];

        expect(successResultFallbackEntryIndices(entries), isEmpty);
      },
    );

    test('does not let a later turn hide an earlier missing answer', () {
      final entries = <ChatEntry>[
        ServerChatEntry(_result(result: 'Repeated answer')),
        ServerChatEntry(_assistantWithText('later', 'Repeated answer')),
        ServerChatEntry(_result(result: 'Repeated answer')),
      ];

      expect(successResultFallbackEntryIndices(entries), {0});
    });

    test('uses result text when only a progress update exists', () {
      final entries = <ChatEntry>[
        UserChatEntry('inspect this'),
        ServerChatEntry(_assistantWithText('progress', 'Checking files')),
        ServerChatEntry(_toolResult('tool-call')),
        ServerChatEntry(_result(result: 'Final summary')),
      ];

      expect(successResultFallbackEntryIndices(entries), {3});
    });
  });
}

AssistantServerMessage _assistant(String id) => AssistantServerMessage(
  message: AssistantMessage(
    id: id,
    role: 'assistant',
    content: [TextContent(text: id)],
    model: 'codex',
  ),
);

ToolResultMessage _toolResult(String id) =>
    ToolResultMessage(toolUseId: id, content: 'ok');

AssistantServerMessage _assistantWithText(String id, String text) =>
    AssistantServerMessage(
      message: AssistantMessage(
        id: id,
        role: 'assistant',
        content: [TextContent(text: text)],
        model: 'codex',
      ),
    );

AssistantServerMessage _toolAssistant(String id) => AssistantServerMessage(
  message: AssistantMessage(
    id: 'assistant-$id',
    role: 'assistant',
    content: [ToolUseContent(id: id, name: 'Read', input: const {})],
    model: 'codex',
  ),
);

ResultMessage _result({String? result}) =>
    ResultMessage(subtype: 'success', result: result);
