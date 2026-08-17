<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompanySetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CompanySettingController extends Controller
{
    public function show()
    {
        return response()->json($this->payload(CompanySetting::current()));
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:255'],
            'ruc' => ['nullable', 'string', 'max:11'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'website' => ['nullable', 'string', 'max:255'],
        ]);

        $company = CompanySetting::current();
        $company->update($data);

        return response()->json($this->payload($company->fresh()));
    }

    public function uploadLogo(Request $request)
    {
        $request->validate([
            'logo' => ['required', 'image', 'max:2048'],
        ]);

        $company = CompanySetting::current();

        if ($company->logo_path) {
            Storage::disk('public')->delete($company->logo_path);
        }

        $path = $request->file('logo')->store('company', 'public');
        $company->update(['logo_path' => $path]);

        return response()->json($this->payload($company->fresh()));
    }

    private function payload(CompanySetting $company): array
    {
        return [
            'id' => $company->id,
            'name' => $company->name,
            'ruc' => $company->ruc,
            'address' => $company->address,
            'city' => $company->city,
            'phone' => $company->phone,
            'email' => $company->email,
            'website' => $company->website,
            'logo_url' => $company->logoUrl(),
        ];
    }
}
