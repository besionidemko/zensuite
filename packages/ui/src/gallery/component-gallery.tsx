/** Shows every component in every state, to review the design system in one place. */
import { ControlExamples } from './control-examples.tsx';
import { FeedbackExamples } from './feedback-examples.tsx';
import { FoundationExamples } from './foundation-examples.tsx';
import { OverlayExamples } from './overlay-examples.tsx';
import { WorkExamples } from './work-examples.tsx';

export function ComponentGallery() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="pb-6 text-xl font-semibold">ZenSuite components</h1>
      <FoundationExamples />
      <ControlExamples />
      <FeedbackExamples />
      <OverlayExamples />
      <WorkExamples />
    </main>
  );
}
