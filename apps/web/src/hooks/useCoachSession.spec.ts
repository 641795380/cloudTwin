import { act, renderHook } from '@testing-library/react';
import { useCoachSession } from './useCoachSession';

describe('useCoachSession', () => {
  it('keeps Coach practice available after the learner reaches the threshold', () => {
    const { result } = renderHook(() => useCoachSession());

    act(() => result.current.startTry());
    act(() => result.current.submitMockAttempt());
    act(() => result.current.continueAfterFeedback());
    act(() => result.current.submitMockAttempt());

    expect(result.current.stage).toBe('feedback');
    expect(result.current.readyForChallenge).toBe(true);

    act(() => result.current.continueAfterFeedback());
    expect(result.current.stage).toBe('retry');
    expect(result.current.readyForChallenge).toBe(true);
  });
});
