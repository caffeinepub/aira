import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useSaveUserProfile } from "../hooks/useQueries";

interface ProfileSetupModalProps {
  open: boolean;
}

export default function ProfileSetupModal({ open }: ProfileSetupModalProps) {
  const [name, setName] = useState("");
  const mutation = useSaveUserProfile();

  const handleSave = async () => {
    if (!name.trim()) return;
    await mutation.mutateAsync({ name: name.trim() });
  };

  return (
    <Dialog open={open}>
      <DialogContent
        className="bg-card border-border max-w-sm"
        data-ocid="profile_setup.dialog"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <span className="gradient-text">Welcome to Aira!</span>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Choose a display name to get started creating AI videos.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="display-name">Display Name</Label>
            <Input
              id="display-name"
              placeholder="e.g. CyberArtist42"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-ocid="profile_setup.input"
              className="bg-accent border-border"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
              }}
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={!name.trim() || mutation.isPending}
            data-ocid="profile_setup.submit_button"
            className="w-full gradient-btn border-0 text-white font-semibold"
          >
            {mutation.isPending ? "Saving..." : "Get Started"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
