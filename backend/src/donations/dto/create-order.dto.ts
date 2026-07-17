import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateOrderDto {
  // ₹100 floor (not just Razorpay's own ₹1 minimum) so every recorded
  // donation is large enough to be worth issuing an 80G tax receipt for.
  @IsNumber()
  @Min(100, { message: 'Donation amount must be at least ₹100' })
  amount: number;

  @IsString()
  @IsOptional()
  projectId?: string;
}
