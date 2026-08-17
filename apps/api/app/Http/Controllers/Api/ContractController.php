<?php

namespace App\Http\Controllers\Api;

use App\Enums\ContractStatus;
use App\Http\Controllers\Controller;
use App\Jobs\GenerateContractPdf;
use App\Models\Contract;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ContractController extends Controller
{
    public function index()
    {
        return response()->json([
            'data' => Contract::query()
                ->with(['client.person', 'lot.block.stage.urbanization.project', 'paymentPlan'])
                ->latest()
                ->get()
                ->map(fn (Contract $contract) => $this->payload($contract)),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'client_id' => ['required', 'exists:clients,id'],
            'lot_id' => ['required', 'exists:lots,id'],
            'reservation_id' => ['nullable', 'exists:reservations,id'],
            'payment_plan_id' => ['nullable', 'exists:payment_plans,id'],
        ]);

        $count = Contract::query()->count() + 1;
        $data['number'] = 'CTR-'.now()->format('Y').'-'.str_pad((string) $count, 4, '0', STR_PAD_LEFT);
        $data['status'] = ContractStatus::Draft;

        $contract = Contract::query()->create($data);

        GenerateContractPdf::dispatch($contract->id);

        return response()->json($this->payload($contract->load(['client.person', 'lot'])), 201);
    }

    public function generate(Contract $contract)
    {
        GenerateContractPdf::dispatchSync($contract->id);

        return response()->json($this->payload($contract->fresh(['client.person', 'lot'])));
    }

    public function download(Contract $contract)
    {
        if (! $contract->pdf_path || ! Storage::disk('public')->exists($contract->pdf_path)) {
            GenerateContractPdf::dispatchSync($contract->id);
            $contract->refresh();
        }

        return Storage::disk('public')->download($contract->pdf_path, $contract->number.'.pdf');
    }

    private function payload(Contract $contract): array
    {
        return [
            ...$contract->toArray(),
            'pdf_url' => $contract->pdfUrl(),
        ];
    }
}
