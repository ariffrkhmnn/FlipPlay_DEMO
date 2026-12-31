<?php

namespace App\Http\Controllers;

use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;

/**
 * Katalog PUBLIK FlipPlay: hanya membaca (GET), tanpa login.
 * Operasi tulis (create/update/delete) ada di CreatorMediaController (Creator Studio).
 */
class MediaController extends Controller
{
    /**
     * GET /api/media
     * Filter opsional: ?search=judul &type=anime &genre=Action &available=1
     * Pakai withCount (bukan with('users')) supaya data pengguna tidak terbuka untuk publik.
     */
    public function index(Request $request)
    {
        $media = Media::withCount('users')
            ->when($request->filled('search'), fn ($q) => $q->where('title', 'like', '%' . $request->search . '%'))
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->type))
            ->when($request->filled('genre'), fn ($q) => $q->where('genre', $request->genre))
            ->when($request->has('available'), fn ($q) => $q->where('is_available', $request->boolean('available')))
            ->orderBy('title')
            ->paginate(10)
            ->withQueryString();

        return MediaResource::collection($media);
    }

    /**
     * GET /api/media/{media}  -> 404 otomatis kalau id tidak ada (Route Model Binding)
     */
    public function show(Media $media)
    {
        return new MediaResource($media->loadCount('users'));
    }
}
