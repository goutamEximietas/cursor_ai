'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add screenSelectReason in applications
    await queryInterface.addColumn('Applications', 'screenSelectReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove screenSelectReason in applications
    await queryInterface.removeColumn('Applications', 'screenSelectReason');
  },
};
