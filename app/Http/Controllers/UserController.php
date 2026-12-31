<?php

namespace App\Http\Controllers;

use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Semua route di controller ini PROTECTED (auth:api).
 * Pendaftaran user baru sekarang lewat POST /api/auth/register (AuthController),
 * jadi POST /api/users dari Modul 4 dihapus.
 */
class UserController extends Controller
{
    /**
     * Pemilik data atau creator boleh melihat; selain itu 403.
     */
    private function authorizeSelfOrCreator(User $user): void
    {
        $auth = auth('api')->user();

        abort_unless($auth->id === $user->id || $auth->isCreator(), 403, 'Forbidden');
    }

    /**
     * Koleksi hanya boleh diubah oleh pemiliknya sendiri.
     */
    private function authorizeSelf(User $user): void
    {
        abort_unless(auth('api')->id() === $user->id, 403, 'Forbidden');
    }

    /**
     * GET /api/users  (role:creator, dipasang di routes)
     */
    public function index()
    {
        $users = User::withCount('media')->paginate(10);

        return UserResource::collection($users);
    }

    /**
     * GET /api/users/{user}  -> user beserta koleksi mediannya (diri sendiri atau creator)
     */
    public function show(User $user)
    {
        $this->authorizeSelfOrCreator($user);

        return new UserResource($user->load('media'));
    }

    // ---------------------------------------------------------------
    // CUSTOM ACTION: mengubah RELASI (pivot media_user)
    // ---------------------------------------------------------------

    /**
     * GET /api/users/{user}/collection
     */
    public function collection(User $user)
    {
        $this->authorizeSelfOrCreator($user);

        return MediaResource::collection(
            $user->media()->orderBy('title')->paginate(10)
        );
    }

    /**
     * POST /api/users/{user}/collection   body: { "media_id": 1 }
     * Media yang belum tersedia atau sudah ada di koleksi ditolak (409).
     */
    public function addToCollection(Request $request, User $user)
    {
        $this->authorizeSelf($user);

        $validated = $request->validate([
            'media_id' => 'required|integer|exists:media,id',
        ], [
            'media_id.required' => 'media_id wajib diisi',
            'media_id.exists' => 'Media dengan media_id tersebut tidak ditemukan',
        ]);

        $media = Media::findOrFail($validated['media_id']);

        if (!$media->is_available) {
            return response()->json(['message' => 'Media belum tersedia (segera hadir)'], 409);
        }

        if ($user->media()->where('media.id', $media->id)->exists()) {
            return response()->json(['message' => 'Media sudah ada di koleksi'], 409);
        }

        $user->media()->attach($media->id);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
            'data' => new MediaResource($media),
        ], 201);
    }

    /**
     * DELETE /api/users/{user}/collection/{media}
     */
    public function removeFromCollection(User $user, Media $media)
    {
        $this->authorizeSelf($user);

        if (!$user->media()->where('media.id', $media->id)->exists()) {
            return response()->json(['message' => 'Media tidak ada di koleksi pengguna ini'], 404);
        }

        $user->media()->detach($media->id);

        return response()->json(['message' => 'Media berhasil dihapus dari koleksi']);
    }
}
