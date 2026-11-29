"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Upload,
  Calendar,
  Sparkles,
  ExternalLink,
  ImageIcon,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ConfirmModal } from "@/components/ui/modal";

export interface HeroSlideItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  altText: string;
  buttonText: string;
  buttonUrl: string;
  secondaryButtonText?: string | null;
  secondaryButtonUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  publishStart?: string | null;
  publishEnd?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AdminSlideshowClientProps {
  initialSlides: HeroSlideItem[];
}

export function AdminSlideshowClient({ initialSlides }: AdminSlideshowClientProps) {
  const [slides, setSlides] = React.useState<HeroSlideItem[]>(initialSlides);
  const [isEditorOpen, setIsEditorOpen] = React.useState(false);
  const [editingSlide, setEditingSlide] = React.useState<HeroSlideItem | null>(null);
  const [previewSlide, setPreviewSlide] = React.useState<HeroSlideItem | null>(null);
  const [deleteSlideId, setDeleteSlideId] = React.useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Form State
  const [formTitle, setFormTitle] = React.useState("");
  const [formDescription, setFormDescription] = React.useState("");
  const [formImageUrl, setFormImageUrl] = React.useState("");
  const [formAltText, setFormAltText] = React.useState("");
  const [formButtonText, setFormButtonText] = React.useState("Book an Appointment");
  const [formButtonUrl, setFormButtonUrl] = React.useState("/student/book");
  const [formSecondaryText, setFormSecondaryText] = React.useState("Explore Services");
  const [formSecondaryUrl, setFormSecondaryUrl] = React.useState("/services");
  const [formDisplayOrder, setFormDisplayOrder] = React.useState(1);
  const [formIsActive, setFormIsActive] = React.useState(true);
  const [formPublishStart, setFormPublishStart] = React.useState("");
  const [formPublishEnd, setFormPublishEnd] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const openCreateModal = () => {
    setEditingSlide(null);
    setFormTitle("");
    setFormDescription("");
    setFormImageUrl("");
    setFormAltText("");
    setFormButtonText("Book an Appointment");
    setFormButtonUrl("/student/book");
    setFormSecondaryText("Explore Services");
    setFormSecondaryUrl("/services");
    setFormDisplayOrder(slides.length + 1);
    setFormIsActive(true);
    setFormPublishStart("");
    setFormPublishEnd("");
    setFormError(null);
    setIsEditorOpen(true);
  };

  const openEditModal = (slide: HeroSlideItem) => {
    setEditingSlide(slide);
    setFormTitle(slide.title);
    setFormDescription(slide.description);
    setFormImageUrl(slide.imageUrl);
    setFormAltText(slide.altText);
    setFormButtonText(slide.buttonText || "Book an Appointment");
    setFormButtonUrl(slide.buttonUrl || "/student/book");
    setFormSecondaryText(slide.secondaryButtonText || "");
    setFormSecondaryUrl(slide.secondaryButtonUrl || "");
    setFormDisplayOrder(slide.displayOrder);
    setFormIsActive(slide.isActive);
    setFormPublishStart(slide.publishStart ? slide.publishStart.substring(0, 16) : "");
    setFormPublishEnd(slide.publishEnd ? slide.publishEnd.substring(0, 16) : "");
    setFormError(null);
    setIsEditorOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFormError("Only JPG, PNG, and WebP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image file must be under 5 MB.");
      return;
    }

    setIsUploading(true);
    setFormError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/slideshow/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload image");
      }

      setFormImageUrl(data.imageUrl);
      if (!formAltText) {
        setFormAltText(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Image upload failed";
      setFormError(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formTitle.trim()) {
      setFormError("Please enter a slide title.");
      return;
    }
    if (!formDescription.trim()) {
      setFormError("Please enter a short supporting description.");
      return;
    }
    if (!formImageUrl.trim()) {
      setFormError("Please upload or provide an image URL.");
      return;
    }
    if (!formAltText.trim()) {
      setFormError("Please provide an alt text description for accessibility.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      title: formTitle.trim(),
      description: formDescription.trim(),
      imageUrl: formImageUrl.trim(),
      altText: formAltText.trim(),
      buttonText: formButtonText.trim() || "Book an Appointment",
      buttonUrl: formButtonUrl.trim() || "/student/book",
      secondaryButtonText: formSecondaryText.trim() || null,
      secondaryButtonUrl: formSecondaryUrl.trim() || null,
      displayOrder: Number(formDisplayOrder) || 1,
      isActive: formIsActive,
      publishStart: formPublishStart ? new Date(formPublishStart).toISOString() : null,
      publishEnd: formPublishEnd ? new Date(formPublishEnd).toISOString() : null,
    };

    try {
      const url = editingSlide
        ? `/api/admin/slideshow/${editingSlide.id}`
        : "/api/admin/slideshow";
      const method = editingSlide ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save slide");
      }

      if (editingSlide) {
        setSlides((prev) =>
          prev.map((s) => (s.id === editingSlide.id ? { ...s, ...data.slide } : s))
        );
        setStatusMessage({ type: "success", message: "Slide updated successfully." });
      } else {
        setSlides((prev) => [...prev, data.slide].sort((a, b) => a.displayOrder - b.displayOrder));
        setStatusMessage({ type: "success", message: "New slide created successfully." });
      }

      setIsEditorOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save slide";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (slide: HeroSlideItem) => {
    try {
      const newStatus = !slide.isActive;
      const res = await fetch(`/api/admin/slideshow/${slide.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: newStatus }),
      });

      if (!res.ok) throw new Error("Failed to update status");

      setSlides((prev) =>
        prev.map((s) => (s.id === slide.id ? { ...s, isActive: newStatus } : s))
      );
      setStatusMessage({
        type: "success",
        message: `Slide "${slide.title}" is now ${newStatus ? "Active" : "Inactive"}.`,
      });
    } catch {
      setStatusMessage({ type: "error", message: "Failed to update slide status." });
    }
  };

  const handleMoveOrder = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const newSlides = [...slides];
    const [moved] = newSlides.splice(index, 1);
    newSlides.splice(targetIndex, 0, moved);

    // Optimistically update order numbers
    const updated = newSlides.map((s, i) => ({ ...s, displayOrder: i + 1 }));
    setSlides(updated);

    try {
      const res = await fetch("/api/admin/slideshow/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slideIds: updated.map((s) => s.id) }),
      });

      if (!res.ok) throw new Error("Failed to persist order");
      setStatusMessage({ type: "success", message: "Slide order updated successfully." });
    } catch {
      setStatusMessage({ type: "error", message: "Failed to reorder slides." });
    }
  };

  const handleDeleteSlide = async () => {
    if (!deleteSlideId) return;

    try {
      const res = await fetch(`/api/admin/slideshow/${deleteSlideId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete slide");

      setSlides((prev) => prev.filter((s) => s.id !== deleteSlideId));
      setStatusMessage({ type: "success", message: "Slide deleted successfully." });
    } catch {
      setStatusMessage({ type: "error", message: "Failed to delete slide." });
    } finally {
      setDeleteSlideId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#173D78]">
            Hero Slideshow Management
          </h1>
          <p className="mt-1 text-sm text-[#62738C]">
            Configure dynamic homepage hero images, headings, call-to-action buttons, and display
            order.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#D7E1EF] bg-white px-3.5 py-2 text-sm font-medium text-[#173D78] transition-colors hover:bg-[#E8F0FC]"
          >
            <ExternalLink className="h-4 w-4" />
            View Live Homepage
          </Link>
          <Button onClick={openCreateModal} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add New Slide
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div className="relative">
          <Alert tone={statusMessage.type === "success" ? "success" : "error"}>
            {statusMessage.message}
          </Alert>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="absolute right-3 top-3 text-xs text-[#62738C] hover:text-[#173D78]"
          >
            ✕
          </button>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-[#D7E1EF] bg-white">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#62738C]">
              Total Configured Slides
            </p>
            <p className="mt-2 text-2xl font-bold text-[#173D78]">{slides.length}</p>
          </CardContent>
        </Card>
        <Card className="border-[#D7E1EF] bg-white">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#62738C]">
              Active on Homepage
            </p>
            <p className="mt-2 text-2xl font-bold text-[#2457A6]">
              {slides.filter((s) => s.isActive).length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-[#D7E1EF] bg-white">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#62738C]">
              Slide Transition Duration
            </p>
            <p className="mt-2 text-2xl font-bold text-[#263449]">5–6 Seconds</p>
          </CardContent>
        </Card>
      </div>

      {/* Slides List */}
      <Card className="overflow-hidden border-[#D7E1EF] bg-white">
        <div className="border-b border-[#D7E1EF] bg-[#F4F7FC] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#173D78]">Homepage Slides</h2>
        </div>

        {slides.length === 0 ? (
          <div className="p-12 text-center">
            <ImageIcon className="mx-auto h-12 w-12 text-[#62738C]" />
            <h3 className="mt-3 font-heading text-base font-semibold text-[#263449]">
              No hero slides found
            </h3>
            <p className="mt-1 text-sm text-[#62738C]">
              Add your first dynamic slide to replace default fallback content.
            </p>
            <div className="mt-4">
              <Button onClick={openCreateModal}>
                <Plus className="mr-1.5 h-4 w-4" />
                Add Slide
              </Button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#D7E1EF]">
            {slides.map((slide, index) => (
              <div
                key={slide.id}
                className="flex flex-col gap-4 p-5 transition-colors hover:bg-[#F4F7FC]/50 md:flex-row md:items-center"
              >
                {/* Order Controls */}
                <div className="flex items-center gap-1.5 self-start md:self-center">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveOrder(index, "up")}
                      className="rounded p-1 text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78] disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === slides.length - 1}
                      onClick={() => handleMoveOrder(index, "down")}
                      className="rounded p-1 text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78] disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E8F0FC] text-xs font-bold text-[#173D78]">
                    {slide.displayOrder}
                  </span>
                </div>

                {/* Thumbnail */}
                <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-[8px] border border-[#D7E1EF] bg-slate-100">
                  <img
                    src={slide.imageUrl}
                    alt={slide.altText}
                    className="h-full w-full object-cover"
                  />
                  {!slide.isActive && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-[10px] font-semibold text-white">
                      Inactive
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-bold text-[#263449]">
                      {slide.title}
                    </h3>
                    <Badge tone={slide.isActive ? "success" : "neutral"}>
                      {slide.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {slide.publishStart && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#62738C]">
                        <Calendar className="h-3 w-3 text-[#2457A6]" />
                        From {new Date(slide.publishStart).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-[#62738C]">
                    {slide.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    <span className="rounded bg-[#E8F0FC] px-2 py-0.5 font-medium text-[#173D78]">
                      CTA: {slide.buttonText} → {slide.buttonUrl}
                    </span>
                    {slide.secondaryButtonText && (
                      <span className="rounded bg-[#F4F7FC] px-2 py-0.5 font-medium text-[#62738C]">
                        2nd: {slide.secondaryButtonText} → {slide.secondaryButtonUrl}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-1.5 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => setPreviewSlide(slide)}
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[#D7E1EF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#263449] hover:bg-[#E8F0FC] hover:text-[#173D78]"
                    title="Live Preview"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(slide)}
                    className={`inline-flex items-center gap-1 rounded-[8px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      slide.isActive
                        ? "border-[#D7E1EF] text-[#62738C] hover:bg-[#F4F7FC]"
                        : "border-[#2457A6] bg-[#E8F0FC] text-[#173D78] hover:bg-[#D8E5F8]"
                    }`}
                    title={slide.isActive ? "Deactivate" : "Activate"}
                  >
                    {slide.isActive ? (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(slide)}
                    className="rounded-[8px] border border-[#D7E1EF] p-1.5 text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78]"
                    title="Edit Slide"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteSlideId(slide.id)}
                    className="rounded-[8px] border border-[#D7E1EF] p-1.5 text-[#62738C] hover:bg-rose-50 hover:text-rose-600"
                    title="Delete Slide"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Slide Editor Modal */}
      {isEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#263449]/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative my-8 w-full max-w-2xl rounded-[14px] border border-[#D7E1EF] bg-white shadow-elevated">
            <div className="flex items-center justify-between border-b border-[#D7E1EF] px-6 py-4">
              <h3 className="font-heading text-lg font-bold text-[#173D78]">
                {editingSlide ? "Edit Hero Slide" : "Create New Hero Slide"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="rounded-[8px] p-1 text-[#62738C] hover:bg-[#E8F0FC] hover:text-[#173D78]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSlide} className="space-y-4 p-6">
              {formError && <Alert tone="error">{formError}</Alert>}

              {/* Title & Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#263449]">
                  Slide Headline <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Support for Your Student Well-Being"
                  className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#263449]">
                  Short Supporting Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. Confidential, compassionate psychological counseling designed around university life and personal growth."
                  className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  required
                />
              </div>

              {/* Image Upload / Selection */}
              <div className="space-y-2 rounded-[10px] border border-[#D7E1EF] bg-[#F4F7FC] p-4">
                <label className="text-xs font-semibold text-[#173D78]">
                  Slide Image (Upload or URL) <span className="text-rose-500">*</span>
                </label>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={formImageUrl}
                      onChange={(e) => setFormImageUrl(e.target.value)}
                      placeholder="/images/slides/student-wellbeing.jpg or upload below"
                      className="w-full rounded-[10px] border border-[#D7E1EF] bg-white px-3 py-2 text-xs text-[#263449] focus:border-[#2457A6] focus:outline-none"
                    />
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="slide-image-file"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {isUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {isUploading ? "Uploading..." : "Upload New File"}
                    </Button>
                  </div>
                </div>

                <p className="text-[11px] text-[#62738C]">
                  Supported formats: JPG, PNG, WebP (Max 5 MB). Landscape orientation recommended
                  (1600×900 or 1920×1080).
                </p>

                {formImageUrl && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={formImageUrl}
                      alt="Selected preview"
                      className="h-16 w-28 rounded-[8px] border border-[#D7E1EF] object-cover"
                    />
                    <span className="text-xs text-[#2457A6] font-medium">Image active</span>
                  </div>
                )}
              </div>

              {/* Alt Text */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#263449]">
                  Accessibility Alt Text <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formAltText}
                  onChange={(e) => setFormAltText(e.target.value)}
                  placeholder="e.g. University students walking together on campus"
                  className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  required
                />
              </div>

              {/* Buttons Configuration */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">Primary CTA Text</label>
                  <input
                    type="text"
                    value={formButtonText}
                    onChange={(e) => setFormButtonText(e.target.value)}
                    placeholder="Book an Appointment"
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">Primary CTA Destination</label>
                  <input
                    type="text"
                    value={formButtonUrl}
                    onChange={(e) => setFormButtonUrl(e.target.value)}
                    placeholder="/student/book"
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">
                    Secondary CTA Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={formSecondaryText}
                    onChange={(e) => setFormSecondaryText(e.target.value)}
                    placeholder="Explore Services"
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">
                    Secondary CTA Destination
                  </label>
                  <input
                    type="text"
                    value={formSecondaryUrl}
                    onChange={(e) => setFormSecondaryUrl(e.target.value)}
                    placeholder="/services"
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
              </div>

              {/* Publication Dates & Status */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(Number(e.target.value))}
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3.5 py-2 text-sm text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">Publish Start (Opt)</label>
                  <input
                    type="datetime-local"
                    value={formPublishStart}
                    onChange={(e) => setFormPublishStart(e.target.value)}
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3 py-2 text-xs text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#263449]">Publish End (Opt)</label>
                  <input
                    type="datetime-local"
                    value={formPublishEnd}
                    onChange={(e) => setFormPublishEnd(e.target.value)}
                    className="w-full rounded-[10px] border border-[#D7E1EF] px-3 py-2 text-xs text-[#263449] focus:border-[#2457A6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="slide-is-active"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D7E1EF] text-[#173D78] focus:ring-[#2457A6]"
                />
                <label htmlFor="slide-is-active" className="text-sm font-medium text-[#263449]">
                  Enable this slide on homepage (Active)
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-[#D7E1EF] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditorOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting || isUploading}>
                  {isSubmitting ? "Saving..." : editingSlide ? "Update Slide" : "Publish Slide"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Slide Preview Modal */}
      {previewSlide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-[16px] bg-slate-900 shadow-2xl">
            <div className="absolute right-4 top-4 z-20">
              <button
                type="button"
                onClick={() => setPreviewSlide(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
              >
                ✕
              </button>
            </div>

            <div className="relative min-h-[420px] w-full overflow-hidden sm:min-h-[480px]">
              <img
                src={previewSlide.imageUrl}
                alt={previewSlide.altText}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#173D78]/95 via-[#173D78]/70 to-transparent" />

              <div className="relative z-10 flex h-full min-h-[420px] flex-col justify-center px-8 py-12 sm:min-h-[480px] sm:px-14 lg:max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-[8px] bg-white/15 px-3 py-1 text-xs font-semibold text-[#E8F0FC] backdrop-blur-sm self-start">
                  <Sparkles className="h-3.5 w-3.5 text-[#E8F0FC]" />
                  <span>Previewing Slide #{previewSlide.displayOrder}</span>
                </div>

                <h2 className="mt-4 font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                  {previewSlide.title}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#E8F0FC]/95 sm:text-base">
                  {previewSlide.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center rounded-[10px] bg-white px-5 py-2.5 text-sm font-semibold text-[#173D78] shadow-sm">
                    {previewSlide.buttonText}
                  </span>
                  {previewSlide.secondaryButtonText && (
                    <span className="inline-flex items-center rounded-[10px] border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm">
                      {previewSlide.secondaryButtonText}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={deleteSlideId !== null}
        title="Delete Hero Slide"
        description="Are you sure you want to permanently delete this hero slide? This action cannot be undone."
        confirmLabel="Delete Slide"
        variant="danger"
        onConfirm={handleDeleteSlide}
        onClose={() => setDeleteSlideId(null)}
      />
    </div>
  );
}
