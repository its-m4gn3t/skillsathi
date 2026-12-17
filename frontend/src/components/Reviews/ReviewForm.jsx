import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import RatingStars from '@/components/ui/RatingStars';
import { createReview } from '@/services/reviews';

const ReviewForm = ({ bookingId, onReviewSubmit }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!rating) return toast.error('Please select a star rating.');
    if (!comment.trim()) return toast.error('Please write a comment.');
    setLoading(true);
    try {
      const data = await createReview({ bookingId, rating, comment: comment.trim() });
      toast.success('Thank you for your review!');
      setRating(0);
      setComment('');
      onReviewSubmit?.(data?.review);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to submit review.');
    } finally {
      setLoading(false);
    }
    return undefined;
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-2">
        <Label>Your Rating</Label>
        <RatingStars value={rating} onChange={setRating} size={26} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="comment">Your Review</Label>
        <Textarea
          id="comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Tell us about your experience..."
        />
      </div>
      <Button type="submit" disabled={loading}>
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Submit Review
      </Button>
    </form>
  );
};

export default ReviewForm;
