import { Injectable } from '@nestjs/common';
import { Priority, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary() {
    const now = new Date();

    const [open, inProgress, critical, waitingUser, resolved, slaExpired, total] = await Promise.all([
      this.prisma.ticket.count({ where: { status: TicketStatus.OPEN } }),
      this.prisma.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
      this.prisma.ticket.count({ where: { priority: Priority.CRITICAL, status: { notIn: [TicketStatus.CLOSED, TicketStatus.CANCELED] } } }),
      this.prisma.ticket.count({ where: { status: TicketStatus.WAITING_USER } }),
      this.prisma.ticket.count({ where: { status: TicketStatus.RESOLVED } }),
      this.prisma.ticket.count({
        where: {
          slaResolutionDueAt: { lt: now },
          status: { notIn: [TicketStatus.RESOLVED, TicketStatus.CLOSED, TicketStatus.CANCELED] },
        },
      }),
      this.prisma.ticket.count(),
    ]);

    return {
      total,
      open,
      inProgress,
      critical,
      waitingUser,
      resolved,
      slaExpired,
    };
  }
}
