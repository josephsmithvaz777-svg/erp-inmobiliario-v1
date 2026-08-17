<?php

namespace App\Http\Controllers\Api;

use App\Enums\InstallmentType;
use App\Enums\LotStatus;
use App\Enums\ReservationStatus;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Installment;
use App\Models\Lead;
use App\Models\Lot;
use App\Models\Payment;
use App\Models\PaymentPlan;
use App\Models\Reservation;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SalesController extends Controller
{
    public function reservations()
    {
        return response()->json([
            'data' => Reservation::query()
                ->with(['lot.block.stage.urbanization.project', 'lead.person', 'client.person', 'user'])
                ->latest()
                ->get(),
        ]);
    }

    public function storeReservation(Request $request)
    {
        $data = $request->validate([
            'lot_id' => ['required', 'exists:lots,id'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'reserved_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'method' => ['nullable', 'in:cash,transfer,yape,plin,card'],
        ]);

        return DB::transaction(function () use ($data, $request) {
            $lot = Lot::query()->lockForUpdate()->findOrFail($data['lot_id']);

            if ($lot->status !== LotStatus::Available) {
                abort(422, 'El lote no está disponible.');
            }

            $clientId = $data['client_id'] ?? null;
            if (! $clientId && ! empty($data['lead_id'])) {
                $lead = Lead::query()->findOrFail($data['lead_id']);
                $clientId = Client::query()->firstOrCreate(
                    ['person_id' => $lead->person_id],
                    ['notes' => 'Creado al separar lote']
                )->id;
            }

            $reservation = Reservation::query()->create([
                'lot_id' => $lot->id,
                'lead_id' => $data['lead_id'] ?? null,
                'client_id' => $clientId,
                'user_id' => $request->user()->id,
                'amount' => $data['amount'],
                'reserved_at' => $data['reserved_at'] ?? now()->toDateString(),
                'expires_at' => $data['expires_at'] ?? now()->addDays(7)->toDateString(),
                'status' => ReservationStatus::Active,
                'notes' => $data['notes'] ?? null,
            ]);

            $lot->update(['status' => LotStatus::Reserved]);

            Payment::query()->create([
                'reservation_id' => $reservation->id,
                'client_id' => $clientId,
                'user_id' => $request->user()->id,
                'amount' => $data['amount'],
                'method' => $data['method'] ?? 'cash',
                'paid_at' => $reservation->reserved_at,
                'notes' => 'Pago de separación',
            ]);

            return response()->json($reservation->load(['lot', 'client.person', 'lead.person']), 201);
        });
    }

    public function paymentPlans()
    {
        return response()->json([
            'data' => PaymentPlan::query()
                ->with(['client.person', 'lot.block', 'installments', 'reservation'])
                ->latest()
                ->get(),
        ]);
    }

    public function storePaymentPlan(Request $request)
    {
        $data = $request->validate([
            'reservation_id' => ['nullable', 'exists:reservations,id'],
            'client_id' => ['required', 'exists:clients,id'],
            'lot_id' => ['required', 'exists:lots,id'],
            'total_amount' => ['required', 'numeric', 'min:0'],
            'down_payment' => ['required', 'numeric', 'min:0'],
            'installment_count' => ['required', 'integer', 'min:1'],
            'first_due_date' => ['nullable', 'date'],
        ]);

        return DB::transaction(function () use ($data) {
            $plan = PaymentPlan::query()->create([
                'reservation_id' => $data['reservation_id'] ?? null,
                'client_id' => $data['client_id'],
                'lot_id' => $data['lot_id'],
                'total_amount' => $data['total_amount'],
                'down_payment' => $data['down_payment'],
                'installment_count' => $data['installment_count'],
                'currency' => 'PEN',
                'status' => 'active',
            ]);

            $start = Carbon::parse($data['first_due_date'] ?? now()->addMonth()->startOfMonth());
            $balance = (float) $data['total_amount'] - (float) $data['down_payment'];
            $count = (int) $data['installment_count'];
            $share = round($balance / $count, 2);

            Installment::query()->create([
                'payment_plan_id' => $plan->id,
                'type' => InstallmentType::DownPayment,
                'number' => 0,
                'due_date' => now()->toDateString(),
                'amount' => $data['down_payment'],
                'paid_amount' => 0,
                'status' => 'pending',
            ]);

            for ($i = 1; $i <= $count; $i++) {
                $amount = $i === $count ? round($balance - ($share * ($count - 1)), 2) : $share;
                Installment::query()->create([
                    'payment_plan_id' => $plan->id,
                    'type' => InstallmentType::Installment,
                    'number' => $i,
                    'due_date' => $start->copy()->addMonths($i - 1)->toDateString(),
                    'amount' => $amount,
                    'paid_amount' => 0,
                    'status' => 'pending',
                ]);
            }

            Lot::query()->whereKey($data['lot_id'])->update(['status' => LotStatus::InProcess]);

            if (! empty($data['reservation_id'])) {
                Reservation::query()->whereKey($data['reservation_id'])->update([
                    'status' => ReservationStatus::Converted,
                ]);
            }

            return response()->json($plan->load('installments'), 201);
        });
    }

    public function payments()
    {
        return response()->json([
            'data' => Payment::query()
                ->with(['client.person', 'installment.paymentPlan', 'reservation.lot', 'user'])
                ->latest('paid_at')
                ->limit(200)
                ->get(),
        ]);
    }

    public function storePayment(Request $request)
    {
        $data = $request->validate([
            'installment_id' => ['required', 'exists:installments,id'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', 'in:cash,transfer,yape,plin,card'],
            'paid_at' => ['nullable', 'date'],
            'reference' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string'],
        ]);

        return DB::transaction(function () use ($data, $request) {
            $installment = Installment::query()->lockForUpdate()->findOrFail($data['installment_id']);
            $amount = (float) $data['amount'];

            if ($amount > $installment->remaining() + 0.009) {
                abort(422, 'El monto supera el saldo de la cuota.');
            }

            $payment = Payment::query()->create([
                'installment_id' => $installment->id,
                'client_id' => $installment->paymentPlan->client_id,
                'user_id' => $request->user()->id,
                'amount' => $amount,
                'method' => $data['method'],
                'paid_at' => $data['paid_at'] ?? now()->toDateString(),
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            $installment->paid_amount = (float) $installment->paid_amount + $amount;
            $installment->refreshStatus();

            $plan = $installment->paymentPlan->load('installments');
            $allPaid = $plan->installments->every(fn (Installment $item) => $item->status->value === 'paid');
            if ($allPaid) {
                $plan->lot()->update(['status' => LotStatus::Sold]);
            }

            return response()->json($payment->load(['installment', 'client.person']), 201);
        });
    }

    public function destroyReservation(Reservation $reservation)
    {
        if (PaymentPlan::query()->where('reservation_id', $reservation->id)->exists()) {
            throw ValidationException::withMessages([
                'reservation' => ['No se puede eliminar: la separación ya tiene plan de pagos. Elimínalo primero en Tesorería → Pagos.'],
            ]);
        }

        return DB::transaction(function () use ($reservation) {
            $lotId = $reservation->lot_id;
            Payment::query()->where('reservation_id', $reservation->id)->delete();
            $reservation->delete();
            $this->refreshLotStatus($lotId);

            return response()->json(['ok' => true]);
        });
    }

    public function destroyPaymentPlan(PaymentPlan $paymentPlan)
    {
        if (\App\Models\Contract::query()->where('payment_plan_id', $paymentPlan->id)->exists()) {
            throw ValidationException::withMessages([
                'plan' => ['No se puede eliminar: hay un contrato vinculado. Revísalo en Contratos.'],
            ]);
        }

        return DB::transaction(function () use ($paymentPlan) {
            $lotId = $paymentPlan->lot_id;
            $installmentIds = $paymentPlan->installments()->pluck('id');
            Payment::query()->whereIn('installment_id', $installmentIds)->delete();
            $paymentPlan->delete();
            $this->refreshLotStatus($lotId);

            return response()->json(['ok' => true]);
        });
    }

    private function refreshLotStatus(int $lotId): void
    {
        $lot = Lot::query()->find($lotId);
        if (! $lot) {
            return;
        }

        $hasPlan = PaymentPlan::query()->where('lot_id', $lotId)->exists();
        $hasActiveReservation = Reservation::query()
            ->where('lot_id', $lotId)
            ->where('status', ReservationStatus::Active)
            ->exists();

        if ($hasPlan) {
            $lot->update(['status' => LotStatus::InProcess]);

            return;
        }

        if ($hasActiveReservation) {
            $lot->update(['status' => LotStatus::Reserved]);

            return;
        }

        $lot->update(['status' => LotStatus::Available]);
    }
}
