<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;

class AuthController extends Controller
{
    /**
     * POST /api/auth/register  (public)
     * Password dikirim apa adanya: cast 'hashed' di model User yang meng-hash.
     * Role tidak dibaca dari request, jadi selalu 'user' (default kolom di database).
     */
    public function register(RegisterRequest $request)
    {
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => $request->password,
        ]);

        // refresh() supaya kolom role (default dari database) ikut terbaca
        return response()->json([
            'message' => 'User registered successfully',
            'user' => new UserResource($user->refresh()),
        ], 201);
    }

    /**
     * POST /api/auth/login  (public)
     */
    public function login(LoginRequest $request)
    {
        $token = auth('api')->attempt($request->only('email', 'password'));

        if (!$token) {
            return response()->json(['message' => 'Invalid email or password'], 401);
        }

        return response()->json([
            'message' => 'Login successfully',
            'user' => new UserResource(auth('api')->user()),
            'token' => $token,
            'token_type' => 'bearer',
            'expires_in' => auth('api')->factory()->getTTL() * 60, // detik
        ]);
    }

    /**
     * GET /api/auth/me  (protected: auth:api)
     */
    public function me()
    {
        return response()->json([
            'user' => new UserResource(auth('api')->user()),
        ], 200);
    }

    /**
     * POST /api/auth/logout  (protected: auth:api)
     * Token dimasukkan ke blacklist, jadi tidak bisa dipakai lagi (401).
     */
    public function logout()
    {
        auth('api')->logout();

        return response()->json(['message' => 'Successfully logged out']);
    }
}
