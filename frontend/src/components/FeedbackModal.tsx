import { useState } from 'react';
import { MessageSquare, Star, X, CheckCircle } from 'lucide-react';

interface FeedbackModalProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function FeedbackModal({ onShowToast }: FeedbackModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      alert('Please select a star rating first.');
      return;
    }

    const feedbacks = JSON.parse(localStorage.getItem('pot_copilot_feedbacks') || '[]');
    feedbacks.push({
      rating,
      comment: comment.trim(),
      timestamp: new Date().toISOString(),
    });
    localStorage.setItem('pot_copilot_feedbacks', JSON.stringify(feedbacks));

    setSubmitted(true);
    setTimeout(() => {
      setIsOpen(false);
      setSubmitted(false);
      setRating(0);
      setComment('');
      onShowToast('Thank you for your feedback! ⭐', 'success');
    }, 1500);
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 p-3.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-emerald-400 hover:text-emerald-300 shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-emerald-500/10 pointer-events-auto"
        title="Submit Feedback"
        type="button"
        aria-label="Open feedback form"
      >
        <MessageSquare size={18} className="stroke-[2.5]" />
      </button>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-4 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-slide-up relative">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-300 transition-colors"
              type="button"
              aria-label="Close feedback form"
            >
              <X size={16} />
            </button>

            {submitted ? (
              /* Success View */
              <div className="text-center py-6 space-y-3">
                <div className="mx-auto h-12 w-12 rounded-full bg-emerald-950 border border-emerald-500 flex items-center justify-center text-emerald-400">
                  <CheckCircle size={22} className="animate-pulse" />
                </div>
                <h2 className="text-sm font-bold text-zinc-100">Feedback Submitted!</h2>
                <p className="text-xs text-zinc-400 leading-normal max-w-[250px] mx-auto">Your review has been successfully stored. We appreciate your response!</p>
              </div>
            ) : (
              /* Input Form View */
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-zinc-100 flex items-center gap-1.5">
                    <MessageSquare size={16} className="text-emerald-400" />
                    Submit Feedback
                  </h2>
                  <p className="text-xs text-zinc-500">Rate your experience using the hackathon demo.</p>
                </div>

                {/* Stars Rating Selector */}
                <div className="flex items-center gap-1.5 py-1 justify-center">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= (hoverRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-zinc-600 hover:text-amber-400 transition-colors focus:outline-none"
                      >
                        <Star
                          size={24}
                          className={`transition-all duration-150 ${
                            filled ? 'fill-amber-400 text-amber-400 scale-105' : 'text-zinc-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Comment Text */}
                <div className="space-y-1">
                  <label className="block text-[9px] uppercase font-bold text-zinc-500 tracking-wider">Comments</label>
                  <textarea
                    placeholder="Tell us what you liked or what we can improve..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full h-24 rounded-xl border border-zinc-850 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 outline-none focus:border-emerald-500/50 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={rating === 0}
                  className="w-full inline-flex items-center justify-center rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:opacity-40 text-zinc-950 font-bold py-2 text-xs transition-colors"
                >
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
