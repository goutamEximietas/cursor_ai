'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add buRejectReason in applications
    await queryInterface.addColumn('Applications', 'buRejectReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove buRejectReason in applications
    await queryInterface.removeColumn('Applications', 'buRejectReason');
  },
};
