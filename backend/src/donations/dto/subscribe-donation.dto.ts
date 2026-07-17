import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class SubscribeDonationDto {
  // ₹100 floor (not just Razorpay's own ₹1 minimum) so every recorded
  // donation is large enough to be worth issuing an 80G tax receipt for.
  @IsNumber()
  @Min(100, { message: 'Donation amount must be at least ₹100' })
  amount: number;

  @IsString()
  @IsNotEmpty()
  donorName: string;

  @IsEmail()
  @IsNotEmpty()
  donorEmail: string;

  @IsString()
  @IsOptional()
  donorPhone?: string;

  @IsString()
  @IsOptional()
  projectId?: string;
}
