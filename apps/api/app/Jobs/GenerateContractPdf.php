<?php

namespace App\Jobs;

use App\Enums\ContractStatus;
use App\Models\CompanySetting;
use App\Models\Contract;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;

class GenerateContractPdf implements ShouldQueue
{
    use Queueable;

    public function __construct(public int $contractId) {}

    public function handle(): void
    {
        $contract = Contract::query()
            ->with(['client.person', 'lot.block.stage.urbanization.project', 'paymentPlan'])
            ->findOrFail($this->contractId);

        $company = CompanySetting::current();

        $pdf = Pdf::loadView('contracts.pdf', [
            'contract' => $contract,
            'company' => $company,
        ])->setPaper('a4');

        $path = 'contracts/'.$contract->number.'.pdf';
        Storage::disk('public')->put($path, $pdf->output());

        $contract->update([
            'pdf_path' => $path,
            'status' => ContractStatus::Generated,
            'generated_at' => now(),
        ]);
    }
}
