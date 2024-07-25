'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add offerDetails in applications
    await queryInterface.addColumn('Applications', 'offerDetails', {
      type: Sequelize.JSONB,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove offerDetails in applications
    await queryInterface.removeColumn('Applications', 'offerDetails');
  },
};
