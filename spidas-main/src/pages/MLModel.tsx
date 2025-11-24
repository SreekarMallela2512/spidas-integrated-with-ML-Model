import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, User, Cat, ImageIcon, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MLModel = () => {
  const [prediction, setPrediction] = useState<"human" | "animal" | null>(null);
  const [confidence, setConfidence] = useState(0);
  const [loading, setLoading] = useState(false);
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);

  const { toast } = useToast();
  const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

  // --- Simulated Detection (Button Tests) ---
  const classifySim = async (type: "human" | "animal") => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("type", type);
      const res = await fetch(`${API_URL}/test-detection`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      setPrediction(type);
      setConfidence(data.confidence);
      setAnnotatedImage(null);

      toast({
        title: "Classification Complete",
        description: data.message,
      });
    } catch {
      toast({
        title: "Error",
        description: "Could not reach ML backend",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // --- Real YOLOv8 Classification (Upload Image) ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setAnnotatedImage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_URL}/classify`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Classification failed");
      const data = await res.json();

      // Detect majority type
      const humans = data.detections.filter((d: any) => d.label === "Human");
      const animals = data.detections.filter((d: any) => d.label === "Animal");

      if (humans.length > 0) setPrediction("human");
      else if (animals.length > 0) setPrediction("animal");
      else setPrediction(null);

      if (data.detections.length > 0) {
        setConfidence(
          Math.round(
            Math.max(...data.detections.map((d: any) => d.confidence))
          )
        );
      }

      setAnnotatedImage(data.annotated_image);

      toast({
        title: "Detection Complete",
        description: `Detected ${humans.length} Human(s) and ${animals.length} Animal(s)`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Error",
        description: "Failed to classify image",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      e.target.value = ""; // reset file input
    }
  };

  const features = [
    { name: "Motion Pattern", human: "Bipedal, Vertical", animal: "Quadrupedal, Low" },
    { name: "Heat Signature", human: "Concentrated Upper Body", animal: "Distributed Body" },
    { name: "Movement Speed", human: "Moderate & Steady", animal: "Variable & Erratic" },
    { name: "Size Detection", human: "5-7 feet Height", animal: "< 4 feet Height" },
  ];

  return (
    <div className="min-h-screen bg-gradient-hero pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
            ML Classification Model
          </h1>
          <p className="text-xl text-muted-foreground">
            Distinguish between human and animal intrusions using AI
          </p>
        </div>

        {/* Model Info */}
        <Card className="p-8 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <Brain className="w-8 h-8 text-primary" />
            <h2 className="text-2xl font-bold">Model Overview</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-3 text-lg">Training Features</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Motion pattern analysis</li>
                <li>• Heat signature mapping</li>
                <li>• Movement speed tracking</li>
                <li>• Size and shape detection</li>
                <li>• Temporal behavior patterns</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-3 text-lg">Model Specifications</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>• Algorithm: YOLOv8 Neural Network</li>
                <li>• Dataset: COCO + Custom</li>
                <li>• Accuracy: 92%</li>
                <li>• Classes: Human / Animal / Object</li>
              </ul>
            </div>
          </div>
        </Card>

        {/* Interactive Classifier */}
        <Card className="p-8 mb-8">
          <h2 className="text-2xl font-bold mb-6">Interactive Classifier</h2>

          <div className="grid md:grid-cols-3 gap-6 mb-6">
            {/* Simulated Test Buttons */}
            <Button
              onClick={() => classifySim("human")}
              size="lg"
              variant="outline"
              disabled={loading}
              className="h-32 flex flex-col gap-3 hover:border-primary hover:bg-primary/5"
            >
              {loading ? (
                <Loader2 className="w-12 h-12 animate-spin" />
              ) : (
                <User className="w-12 h-12" />
              )}
              <span className="text-lg">Test Human Detection</span>
            </Button>

            <Button
              onClick={() => classifySim("animal")}
              size="lg"
              variant="outline"
              disabled={loading}
              className="h-32 flex flex-col gap-3 hover:border-accent hover:bg-accent/5"
            >
              {loading ? (
                <Loader2 className="w-12 h-12 animate-spin" />
              ) : (
                <Cat className="w-12 h-12" />
              )}
              <span className="text-lg">Test Animal Detection</span>
            </Button>

            {/* Actual File Upload */}
            <label className="h-32 border-2 border-dashed rounded-lg flex flex-col justify-center items-center cursor-pointer hover:bg-muted/50">
              <ImageIcon className="w-10 h-10 mb-2 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Upload Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Detection UI display */}
          {prediction && (
            <div
              className={`p-6 rounded-lg border-2 ${
                prediction === "human"
                  ? "bg-primary/10 border-primary"
                  : "bg-accent/10 border-accent"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  {prediction === "human" ? (
                    <User className="w-8 h-8 text-primary" />
                  ) : (
                    <Cat className="w-8 h-8 text-accent" />
                  )}
                  <div>
                    <h3 className="text-xl font-bold">
                      {prediction === "human" ? "Human Detected" : "Animal Detected"}
                    </h3>
                    <p className="text-muted-foreground">Confidence: {confidence}%</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">{confidence}%</div>
                  <div className="text-sm text-muted-foreground">Accuracy</div>
                </div>
              </div>

              <div className="w-full bg-muted rounded-full h-3">
                <div
                  className={`h-3 rounded-full ${
                    prediction === "human" ? "bg-primary" : "bg-accent"
                  }`}
                  style={{ width: `${confidence}%` }}
                />
              </div>
            </div>
          )}

          {/* Annotated Image */}
          {annotatedImage && (
            <div className="mt-6">
              <img
                src={annotatedImage}
                alt="Annotated Result"
                className="w-full rounded-lg border"
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default MLModel;