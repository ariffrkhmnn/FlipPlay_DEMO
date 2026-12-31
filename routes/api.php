<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreatorMediaController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTE (tanpa token)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

// Katalog publik: hanya membaca.
// parameters(): Laravel mengubah "media" jadi "medium" untuk nama parameter route,
// sehingga Route Model Binding gagal. Ditetapkan manual supaya tetap {media}.
Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

/*
|--------------------------------------------------------------------------
| PROTECTED ROUTE (wajib token JWT: auth:api)  -> 401 kalau belum login
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {

    // --- Boleh diakses semua user yang sudah login (user & creator) ---
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

    // Detail user & koleksi: pemilik data atau creator (dicek di controller, 403 kalau bukan)
    Route::get('users/{user}', [UserController::class, 'show']);
    Route::get('users/{user}/collection', [UserController::class, 'collection']);
    Route::post('users/{user}/collection', [UserController::class, 'addToCollection']);
    Route::delete('users/{user}/collection/{media}', [UserController::class, 'removeFromCollection']);

    /*
    |----------------------------------------------------------------------
    | CREATOR ONLY (role:creator)  -> 403 kalau role bukan creator
    | Urutan middleware wajib: auth:api dulu, baru role.
    |----------------------------------------------------------------------
    */
    Route::middleware('role:creator')->group(function () {
        Route::get('users', [UserController::class, 'index']);

        // Creator Studio: CRUD konten + upload thumbnail -> /api/creator/media
        Route::prefix('creator')->group(function () {
            Route::apiResource('media', CreatorMediaController::class)
                ->parameters(['media' => 'media'])
                ->names('creator.media');
        });
    });
});
