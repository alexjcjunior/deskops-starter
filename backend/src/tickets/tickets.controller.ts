import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AddTicketCommentDto, AssignTicketDto, CreateTicketDto, UpdateTicketStatusDto } from './dto';
import { TicketsService } from './tickets.service';

@UseGuards(JwtAuthGuard)
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('q') q?: string,
  ) {
    return this.ticketsService.findAll({ status, priority, q });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateTicketDto, @Req() req: any) {
    return this.ticketsService.create(dto, req.user.id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto, @Req() req: any) {
    return this.ticketsService.updateStatus(id, dto.status, req.user.id);
  }

  @Patch(':id/assign')
  assign(@Param('id') id: string, @Body() dto: AssignTicketDto, @Req() req: any) {
    return this.ticketsService.assign(id, dto.assigneeId, req.user.id);
  }

  @Post(':id/comments')
  addComment(@Param('id') id: string, @Body() dto: AddTicketCommentDto, @Req() req: any) {
    return this.ticketsService.addComment(id, dto, req.user.id, req.user.role);
  }
}
