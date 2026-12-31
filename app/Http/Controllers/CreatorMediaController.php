<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * CREATOR STUDIO: CRUD konten (Media) + upload thumbnail.
 * Semua route ke controller ini dibungkus auth:api + role:creator (lihat routes/api.php).
 */
class CreatorMediaController extends Controller
{
    /**
     * GET /api/creator/media
     * Semua konten (termasuk yang belum tersedia) beserta pengguna yang mengoleksinya.
     */
    public function index(Request $request)
    {
        $media = Media::with('users')
            ->when($request->filled('search'), fn ($q) => $q->where('title', 'like', '%' . $request->search . '%'))
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->type))
            ->when($request->has('available'), fn ($q) => $q->where('is_available', $request->boolean('available')))
            ->orderBy('title')
            ->paginate(10)
            ->withQueryString();

        return MediaResource::collection($media);
    }

    /**
     * GET /api/creator/media/{media}
     */
    public function show(Media $media)
    {
        return new MediaResource($media->load('users'));
    }

    /**
     * POST /api/creator/media  (JSON atau form-data kalau ada thumbnail)  -> 201 Created
     */
    public function store(StoreMediaRequest $request)
    {
        $data = $request->safe()->except('thumbnail');

        if ($request->hasFile('thumbnail')) {
            // Disk 'public' HARUS disebut eksplisit; default disk adalah 'local' (private, tidak bisa dibuka via URL).
            $data['thumbnail_path'] = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    /**
     * PATCH|PUT /api/creator/media/{media}
     * Catatan upload file: PHP tidak mem-parse multipart/form-data untuk PATCH/PUT.
     * Kalau mau ganti thumbnail, kirim POST dengan field "_method" = "PATCH" (method spoofing).
     */
    public function update(StoreMediaRequest $request, Media $media)
    {
        $data = $request->safe()->except('thumbnail');

        if ($request->hasFile('thumbnail')) {
            // Hapus file lama supaya tidak menumpuk di storage
            if ($media->thumbnail_path) {
                Storage::disk('public')->delete($media->thumbnail_path);
            }
            $data['thumbnail_path'] = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $media->update($data);

        return new MediaResource($media->load('users'));
    }

    /**
     * DELETE /api/creator/media/{media}
     * Baris pivot media_user ikut terhapus (cascadeOnDelete), file thumbnail dihapus manual.
     */
    public function destroy(Media $media)
    {
        if ($media->thumbnail_path) {
            Storage::disk('public')->delete($media->thumbnail_path);
        }

        $media->delete();

        return response()->json(['message' => 'Media berhasil dihapus']);
    }
}
