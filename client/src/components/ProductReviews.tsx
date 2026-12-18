import { useState } from "react";
import { trpc } from "../lib/trpc";
import { Star } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Input } from "./ui/input";
import { useToast } from "../hooks/use-toast";

interface ProductReviewsProps {
  productId: number;
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");

  const { data: reviews = [], refetch } = trpc.reviews.list.useQuery({ productId });
  const { data: average } = trpc.reviews.average.useQuery({ productId });
  const createReview = trpc.reviews.create.useMutation({
    onSuccess: () => {
      toast({ title: "Avaliação enviada com sucesso!" });
      setShowForm(false);
      setRating(0);
      setTitle("");
      setComment("");
      refetch();
    },
    onError: (error) => {
      toast({ 
        title: "Erro ao enviar avaliação", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast({ 
        title: "Selecione uma classificação", 
        variant: "destructive" 
      });
      return;
    }
    createReview.mutate({ productId, rating, title, comment });
  };

  const renderStars = (count: number, size: "sm" | "lg" = "sm") => {
    const starSize = size === "sm" ? 16 : 24;
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={starSize}
            className={star <= count ? "fill-amber-400 text-amber-400" : "text-gray-300"}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Resumo de avaliações */}
      <div className="border-b pb-6">
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-5xl font-bold text-[#8B7355]">
              {average?.average || 0}
            </div>
            <div className="mt-2">{renderStars(Math.round(average?.average || 0), "lg")}</div>
            <div className="text-sm text-gray-600 mt-2">
              {average?.count || 0} avaliações
            </div>
          </div>
          
          <div className="flex-1">
            <Button
              onClick={() => setShowForm(!showForm)}
              className="bg-[#8B7355] hover:bg-[#6d5942] text-white"
            >
              {showForm ? "Cancelar" : "Escrever Avaliação"}
            </Button>
          </div>
        </div>

        {/* Formulário de avaliação */}
        {showForm && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4 bg-gray-50 p-6 rounded-lg">
            <div>
              <label className="block text-sm font-medium mb-2">
                Sua classificação *
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                  >
                    <Star
                      size={32}
                      className={
                        star <= (hoverRating || rating)
                          ? "fill-amber-400 text-amber-400 cursor-pointer"
                          : "text-gray-300 cursor-pointer"
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Título (opcional)
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Resuma sua experiência"
                maxLength={255}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Comentário (opcional)
              </label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte mais sobre sua experiência com o produto"
                rows={4}
              />
            </div>

            <Button
              type="submit"
              disabled={createReview.isPending}
              className="bg-[#8B7355] hover:bg-[#6d5942] text-white"
            >
              {createReview.isPending ? "Enviando..." : "Enviar Avaliação"}
            </Button>
          </form>
        )}
      </div>

      {/* Lista de avaliações */}
      <div className="space-y-6">
        {reviews.length === 0 ? (
          <p className="text-center text-gray-500 py-8">
            Seja o primeiro a avaliar este produto!
          </p>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="border-b pb-6">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{review.userName || "Anônimo"}</span>
                    {review.verified === 1 && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                        Compra verificada
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {renderStars(review.rating)}
                    <span className="text-sm text-gray-500">
                      {new Date(review.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                </div>
              </div>
              
              {review.title && (
                <h4 className="font-medium mt-3 mb-2">{review.title}</h4>
              )}
              
              {review.comment && (
                <p className="text-gray-700">{review.comment}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
